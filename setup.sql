-- Bloom 2027. Jalankan utuh di SQL Editor pada proyek Supabase baru milikmu.
-- Menjalankannya lagi tidak menghapus catatan yang tersimpan.
begin;
create schema if not exists bloom_private;
revoke all on schema bloom_private from public, anon, authenticated;
create sequence if not exists bloom_private.revs;
create table if not exists bloom_private.accounts (
 owner uuid primary key references auth.users(id) on delete cascade,
 salt text not null, verifier text not null, recovery_hash text not null,
 main_key text not null, dream_key text not null,
 failed int not null default 0, pause_until timestamptz
);
create table if not exists bloom_private.sessions(
 owner uuid references bloom_private.accounts(owner) on delete cascade,
 token_hash text primary key, dream boolean not null, expires timestamptz not null,
 parent_hash text references bloom_private.sessions(token_hash) on delete cascade
);
create index if not exists bloom_sessions_owner on bloom_private.sessions(owner);
create table if not exists bloom_private.entries(
 owner uuid references bloom_private.accounts(owner) on delete cascade,
 field text not null, val text not null, rev bigint not null, primary key(owner,field)
);
create index if not exists bloom_changes on bloom_private.entries(owner,rev);
create table if not exists bloom_private.letters(
 owner uuid references bloom_private.accounts(owner) on delete cascade,
 id uuid not null, title text not null, body text not null, posted date not null, opens date not null,
 primary key(owner,id)
);
alter table bloom_private.accounts enable row level security;
alter table bloom_private.sessions enable row level security;
alter table bloom_private.entries enable row level security;
alter table bloom_private.letters enable row level security;
revoke all on all tables in schema bloom_private from public, anon, authenticated;
revoke all on all sequences in schema bloom_private from public, anon, authenticated;

create or replace function bloom_private.h(s text) returns text language sql immutable strict set search_path=''
 as $$ select encode(sha256(convert_to(s,'UTF8')),'hex') $$;
create or replace function bloom_private.random_key() returns text language sql volatile set search_path=''
 as $$ select replace(gen_random_uuid()::text || gen_random_uuid()::text,'-','') $$;

create or replace function public.bloom_api(action text, token text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $bloom$
declare
 u uuid:=auth.uid();
 a bloom_private.accounts%rowtype;
 e bloom_private.entries%rowtype;
 m text:=coalesce(payload->>'mode','');
 f text:=coalesce(payload->>'field','');
 v text:=coalesce(payload->>'val','');
 th text:=bloom_private.h(coalesce(token,''));
 rec text; ticket text; auth_ok boolean; is_dream boolean; wanted boolean;
 changes jsonb; saved bigint; due date;
 now_day date:=(now() at time zone 'Asia/Jakarta')::date;
 bad constant jsonb:='{"status":400}'; closed constant jsonb:='{"status":401}';
 ok constant jsonb:='{"status":200,"body":true}';
begin
 if u is null then return closed; end if;
 if payload is null or jsonb_typeof(payload)<>'object' then return bad; end if;
 select * into a from bloom_private.accounts where owner=u for update;
 if action='access_get' then
   return jsonb_build_object('status',200,'body',jsonb_build_object('owner',u,'salt',coalesce(a.salt,'')));
 end if;
 delete from bloom_private.sessions where owner=u and expires<=now();
 select dream into is_dream from bloom_private.sessions where owner=u and token_hash=th and expires>now();
 if action='access_put' then
   if (payload->>'owner') is distinct from u::text then return closed; end if;
   if m='lock' then
     delete from bloom_private.sessions where owner=u and token_hash=th;
     return ok;
   end if;
   if m not in ('create','login','dream','change','recover') then return bad; end if;
   if (m='create')<>(a.owner is null) then return '{"status":409}'; end if;
   if m='dream' and is_dream is distinct from false then return closed; end if;
   if a.pause_until>now() then return '{"status":429}'; end if;
   auth_ok:=case
     when m='create' then true
     when m='recover' then bloom_private.h(replace(upper(payload->>'code'),'-',''))=a.recovery_hash
     else bloom_private.h(payload->>'proof')=a.verifier end;
   if auth_ok is not true then
     update bloom_private.accounts set failed=case when failed>=4 then 0 else failed+1 end,
       pause_until=case when failed>=4 then now()+interval '60 seconds' else null end where owner=u;
     return '{"status":403}';
   end if;
   if m in ('create','change','recover') then
     if coalesce(payload->>'salt','')!~'^[a-f0-9-]{36}$' or coalesce(payload->>'nextProof','')!~'^[a-f0-9]{64}$' then return bad; end if;
     rec:=upper(replace(gen_random_uuid()::text,'-',''));
     if m='create' then
       insert into bloom_private.accounts(owner,salt,verifier,recovery_hash,main_key,dream_key)
         values(u,payload->>'salt',bloom_private.h(payload->>'nextProof'),bloom_private.h(rec),
         bloom_private.random_key(),bloom_private.random_key()) on conflict do nothing;
       if not found then return '{"status":409}'; end if;
     else
       update bloom_private.accounts set salt=payload->>'salt',verifier=bloom_private.h(payload->>'nextProof'),
         recovery_hash=bloom_private.h(rec),failed=0,pause_until=null where owner=u;
       delete from bloom_private.sessions where owner=u;
     end if;
     return jsonb_build_object('status',200,'body',jsonb_build_object('recovery',rec));
   end if;
   update bloom_private.accounts set failed=0,pause_until=null where owner=u;
   ticket:=bloom_private.random_key();
   insert into bloom_private.sessions(owner,token_hash,dream,expires,parent_hash)
     values(u,bloom_private.h(ticket),m='dream',now()+interval '10 minutes',case when m='dream' then th end);
   return jsonb_build_object('status',200,'body',jsonb_build_object('token',ticket,
     'secret',case when m='dream' then a.dream_key else a.main_key end));
 end if;
 if is_dream is null then return closed; end if;
 wanted:=case when action='plan_get' then coalesce((payload->>'dream')::boolean,false)
              when action='plan_put' then f like 'dream%' else false end;
 if wanted is distinct from is_dream then return closed; end if;
 update bloom_private.sessions set expires=now()+interval '10 minutes' where token_hash=th and owner=u;
 if action='plan_get' then
   select coalesce(jsonb_agg(to_jsonb(t) order by t.rev),'[]'::jsonb) into changes from (
     select field,val,rev from bloom_private.entries where owner=u and rev>coalesce((payload->>'after')::bigint,0)
       and (field like 'dream%')=is_dream order by rev limit 500
   ) t;
   return jsonb_build_object('status',200,'body',jsonb_build_object('owner',u,'rows',changes));
 elsif action='plan_put' then
   if (payload->>'account') is distinct from u::text or f!~'^[a-z]+:[a-zA-Z0-9_.:-]{1,120}$' or
       v not like 'b4.%' or length(v)>1800000 or coalesce(payload->>'base','')!~'^[0-9]{1,18}$' then return bad; end if;
   select * into e from bloom_private.entries where owner=u and field=f;
   if coalesce(e.rev,0)<>(payload->>'base')::bigint then
     if e.rev is null then return bad; end if;
     return jsonb_build_object('status',409,'body',jsonb_build_object('field',f,'val',e.val,'rev',e.rev));
   end if;
   saved:=nextval('bloom_private.revs');
   insert into bloom_private.entries(owner,field,val,rev) values(u,f,v,saved)
     on conflict(owner,field) do update set val=excluded.val,rev=excluded.rev;
   return jsonb_build_object('status',200,'body',jsonb_build_object('field',f,'val',v,'rev',saved));
 elsif action='letters_get' then
   select coalesce(jsonb_agg(to_jsonb(t) order by t.opens,t.posted desc),'[]'::jsonb) into changes from (
     select id,title,opens,posted,case when opens<=now_day then body end as body from bloom_private.letters where owner=u
   ) t;
   return jsonb_build_object('status',200,'body',jsonb_build_object('today',now_day,'letters',changes));
 elsif action='letters_put' then
   if coalesce(payload->>'id','')!~'^[0-9a-f-]{36}$' then return bad; end if;
   if payload->>'remove'='true' then
     delete from bloom_private.letters where owner=u and id=(payload->>'id')::uuid; return ok;
   end if;
   due:=(payload->>'opens')::date;
   if due is null or due<=now_day or due>date '2200-12-31'
      or coalesce(payload->>'title','') not like 'b4.%' or length(payload->>'title')>1100
      or coalesce(payload->>'body','') not like 'b4.%' or length(payload->>'body')>115000 then return bad; end if;
   insert into bloom_private.letters(owner,id,posted,opens,title,body) values(u,(payload->>'id')::uuid,
     now_day,due,payload->>'title',payload->>'body') on conflict do nothing;
   return ok;
 end if;
 return bad;
end;
$bloom$;
revoke all on function public.bloom_api(text,text,jsonb) from public,anon;
grant execute on function public.bloom_api(text,text,jsonb) to authenticated;

insert into storage.buckets(id,name,public) values('bloom-photos','bloom-photos',false)
 on conflict(id) do update set public=false;
drop policy if exists bloom_read on storage.objects;
drop policy if exists bloom_add on storage.objects;
drop policy if exists bloom_remove on storage.objects;
create policy bloom_read on storage.objects for select to authenticated
 using(bucket_id='bloom-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy bloom_add on storage.objects for insert to authenticated
 with check(bucket_id='bloom-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy bloom_remove on storage.objects for delete to authenticated
 using(bucket_id='bloom-photos' and (storage.foldername(name))[1]=auth.uid()::text);
-- Bloom . Jadwal bulanan NU Online, untuk pemasangan lama atau baru.
-- RPC memerlukan pengguna Supabase terautentikasi dan sesi utama Bloom aktif.
do $install$
begin
 if exists (select 1 from pg_available_extensions where name='http') then
  create extension if not exists http with schema extensions;
 end if;
exception when others then
 raise warning 'Aktifkan ekstensi http di schema extensions untuk jadwal otomatis.';
end
$install$;
create or replace function public.bloom_jadwal(ticket text,area text,ym text)
returns jsonb language plpgsql security definer set search_path=pg_catalog, extensions as $nu$
declare
 u uuid:=auth.uid(); result record; target text;
begin
 if u is null or not exists (select 1 from bloom_private.sessions s where s.owner=u
  and not s.dream and s.expires>now() and s.token_hash=bloom_private.h(ticket))
  then return jsonb_build_object('status',403); end if;
 if area is null or ym is null or area !~ '^[a-z-]{3,70}$'
  or ym !~ '^(19[0-9]{2}|20[0-9]{2}|21[0-9]{2}|2200)-(0[1-9]|1[0-2])$'
  or area <> all (string_to_array('kota-banda-aceh,kota-langsa,kota-lhokseumawe,kota-sabang,kota-subulussalam,kab-aceh-barat,kab-aceh-barat-daya,kab-aceh-besar,kab-aceh-jaya,kab-aceh-selatan,kab-aceh-singkil,kab-aceh-tamiang,kab-aceh-tengah,kab-aceh-tenggara,kab-aceh-timur,kab-aceh-utara,kab-bener-meriah,kab-bireuen,kab-gayo-lues,kab-nagan-raya,kab-pidie,kab-pidie-jaya,kab-simeulue,kota-binjai,kota-gunungsitoli,kota-medan,kota-padangsidimpuan,kota-pematangsiantar,kota-sibolga,kota-tanjung-balai,kota-tebing-tinggi,kab-asahan,kab-batu-bara,kab-dairi,kab-deli-serdang,kab-humbang-hasundutan,kab-karo,kab-labuhanbatu,kab-labuhanbatu-selatan,kab-labuhanbatu-utara,kab-langkat,kab-mandailing-natal,kab-nias,kab-nias-barat,kab-nias-selatan,kab-nias-utara,kab-padang-lawas,kab-padang-lawas-utara,kab-pakpak-bharat,kab-samosir,kab-serdang-bedagai,kab-simalungun,kab-tapanuli-selatan,kab-tapanuli-tengah,kab-tapanuli-utara,kab-toba-samosir,kota-bukittinggi,kota-padang,kota-padang-panjang,kota-pariaman,kota-payakumbuh,kota-sawahlunto,kota-solok,kab-agam,kab-dharmasraya,kab-kepulauan-mentawai,kab-lima-puluh-kota,kab-padang-pariaman,kab-pasaman,kab-pasaman-barat,kab-pesisir-selatan,kab-sijunjung,kab-solok,kab-solok-selatan,kab-tanah-datar,kota-dumai,kota-pekanbaru,kab-bengkalis,kab-indragiri-hilir,kab-indragiri-hulu,kab-kampar,kab-kepulauan-meranti,kab-kuantan-singingi,kab-pelalawan,kab-rokan-hilir,kab-rokan-hulu,kab-siak,kota-jambi,kota-sungai-penuh,kab-batanghari,kab-bungo,kab-kerinci,kab-merangin,kab-muaro-jambi,kab-sarolangun,kab-tanjung-jabung-barat,kab-tanjung-jabung-timur,kab-tebo,kota-lubuklinggau,kota-pagar-alam,kota-palembang,kota-prabumulih,kab-banyuasin,kab-empat-lawang,kab-lahat,kab-muara-enim,kab-musi-banyuasin,kab-musi-rawas,kab-musi-rawas-utara,kab-ogan-ilir,kab-ogan-komering-ilir,kab-ogan-komering-ulu,kab-ogan-komering-ulu-selatan,kab-ogan-komering-ulu-timur,kab-penukal-abab-lematang-ilir,kota-bengkulu,kab-bengkulu-selatan,kab-bengkulu-tengah,kab-bengkulu-utara,kab-kaur,kab-kepahiang,kab-lebong,kab-mukomuko,kab-rejang-lebong,kab-seluma,kota-bandar-lampung,kota-metro,kab-lampung-barat,kab-lampung-selatan,kab-lampung-tengah,kab-lampung-timur,kab-lampung-utara,kab-mesuji,kab-pesawaran,kab-pesisir-barat,kab-pringsewu,kab-tanggamus,kab-tulang-bawang,kab-tulang-bawang-barat,kab-way-kanan,kota-pangkal-pinang,kab-bangka,kab-bangka-barat,kab-bangka-selatan,kab-bangka-tengah,kab-belitung,kab-belitung-timur,kota-batam,kota-tanjung-pinang,kab-bintan,kab-karimun,kab-kepulauan-anambas,kab-lingga,kab-natuna,jakarta-barat,jakarta-pusat,jakarta-selatan,jakarta-timur,jakarta-utara,kepulauan-seribu,kota-bandung,kota-banjar,kota-bekasi,kota-bogor,kota-cimahi,kota-cirebon,kota-depok,kota-sukabumi,kota-tasikmalaya,kab-bandung,kab-bandung-barat,kab-bekasi,kab-bogor,kab-ciamis,kab-cianjur,kab-cirebon,kab-garut,kab-indramayu,kab-karawang,kab-kuningan,kab-majalengka,kab-pangandaran,kab-purwakarta,kab-subang,kab-sukabumi,kab-sumedang,kab-tasikmalaya,kota-magelang,kota-pekalongan,kota-salatiga,kota-semarang,kota-surakarta,kota-tegal,kab-banjarnegara,kab-banyumas,kab-batang,kab-blora,kab-boyolali,kab-brebes,kab-cilacap,kab-demak,kab-grobogan,kab-jepara,kab-karanganyar,kab-kebumen,kab-kendal,kab-klaten,kab-kudus,kab-magelang,kab-pati,kab-pekalongan,kab-pemalang,kab-purbalingga,kab-purworejo,kab-rembang,kab-semarang,kab-sragen,kab-sukoharjo,kab-tegal,kab-temanggung,kab-wonogiri,kab-wonosobo,kota-yogyakarta,kab-bantul,kab-gunungkidul,kab-kulon-progo,kab-sleman,kota-batu,kota-blitar,kota-kediri,kota-madiun,kota-malang,kota-mojokerto,kota-pasuruan,kota-probolinggo,kota-surabaya,kab-bangkalan,kab-banyuwangi,kab-blitar,kab-bojonegoro,kab-bondowoso,kab-gresik,kab-jember,kab-jombang,kab-kediri,kab-lamongan,kab-lumajang,kab-madiun,kab-magetan,kab-malang,kab-mojokerto,kab-nganjuk,kab-ngawi,kab-pacitan,kab-pamekasan,kab-pasuruan,kab-ponorogo,kab-probolinggo,kab-sampang,kab-sidoarjo,kab-situbondo,kab-sumenep,kab-trenggalek,kab-tuban,kab-tulungagung,kota-cilegon,kota-serang,kota-tangerang,kota-tangerang-selatan,kab-lebak,kab-pandeglang,kab-serang,kab-tangerang,kota-denpasar,kab-badung,kab-bangli,kab-buleleng,kab-gianyar,kab-jembrana,kab-karangasem,kab-klungkung,kab-tabanan,kota-bima,kota-mataram,kab-bima,kab-dompu,kab-lombok-barat,kab-lombok-tengah,kab-lombok-timur,kab-lombok-utara,kab-sumbawa,kab-sumbawa-barat,kota-kupang,kab-alor,kab-belu,kab-ende,kab-flores-timur,kab-kupang,kab-lembata,kab-malaka,kab-manggarai,kab-manggarai-barat,kab-manggarai-timur,kab-nagekeo,kab-ngada,kab-rote-ndao,kab-sabu-raijua,kab-sikka,kab-sumba-barat,kab-sumba-barat-daya,kab-sumba-tengah,kab-sumba-timur,kab-timor-tengah-selatan,kab-timor-tengah-utara,kota-pontianak,kota-singkawang,kab-bengkayang,kab-kapuas-hulu,kab-kayong-utara,kab-ketapang,kab-kubu-raya,kab-landak,kab-melawi,kab-mempawah,kab-sambas,kab-sanggau,kab-sekadau,kab-sintang,kota-palangka-raya,kab-barito-selatan,kab-barito-timur,kab-barito-utara,kab-gunung-mas,kab-kapuas,kab-katingan,kab-kotawaringin-barat,kab-kotawaringin-timur,kab-lamandau,kab-murung-raya,kab-pulang-pisau,kab-seruyan,kab-sukamara,kota-banjarbaru,kota-banjarmasin,kab-balangan,kab-banjar,kab-barito-kuala,kab-hulu-sungai-selatan,kab-hulu-sungai-tengah,kab-hulu-sungai-utara,kab-kotabaru,kab-tabalong,kab-tanah-bumbu,kab-tanah-laut,kab-tapin,kota-balikpapan,kota-bontang,kota-samarinda,kab-berau,kab-kutai-barat,kab-kutai-kartanegara,kab-kutai-timur,kab-mahakam-ulu,kab-paser,kab-penajam-paser-utara,kota-tarakan,kab-bulungan,kab-malinau,kab-nunukan,kab-tana-tidung,kota-bitung,kota-kotamobagu,kota-manado,kota-tomohon,kab-bolaang-mongondow,kab-bolaang-mongondow-selatan,kab-bolaang-mongondow-timur,kab-bolaang-mongondow-utara,kab-kepulauan-sangihe,kab-kepulauan-siau-tagulandang-biaro,kab-kepulauan-talaud,kab-minahasa,kab-minahasa-selatan,kab-minahasa-tenggara,kab-minahasa-utara,kota-palu,kab-banggai,kab-banggai-kepulauan,kab-banggai-laut,kab-buol,kab-donggala,kab-morowali,kab-morowali-utara,kab-parigi-moutong,kab-poso,kab-sigi,kab-tojo-una-una,kab-toli-toli,kota-makassar,kota-palopo,kota-parepare,kab-bantaeng,kab-barru,kab-bone,kab-bulukumba,kab-enrekang,kab-gowa,kab-jeneponto,kab-kepulauan-selayar,kab-luwu,kab-luwu-timur,kab-luwu-utara,kab-maros,kab-pangkajene-dan-kepulauan,kab-pinrang,kab-sidenreng-rappang,kab-sinjai,kab-soppeng,kab-takalar,kab-tana-toraja,kab-toraja-utara,kab-wajo,kota-baubau,kota-kendari,kab-bombana,kab-buton,kab-buton-selatan,kab-buton-tengah,kab-buton-utara,kab-kolaka,kab-kolaka-timur,kab-kolaka-utara,kab-konawe,kab-konawe-kepulauan,kab-konawe-selatan,kab-konawe-utara,kab-muna,kab-muna-barat,kab-wakatobi,kota-gorontalo,kab-boalemo,kab-bone-bolango,kab-gorontalo,kab-gorontalo-utara,kab-pohuwato,kab-majene,kab-mamasa,kab-mamuju,kab-mamuju-tengah,kab-mamuju-utara,kab-polewali-mandar,kota-ambon,kota-tual,kab-buru,kab-buru-selatan,kab-kepulauan-aru,kab-maluku-barat-daya,kab-maluku-tengah,kab-maluku-tenggara,kab-maluku-tenggara-barat,kab-seram-bagian-barat,kab-seram-bagian-timur,kota-ternate,kota-tidore-kepulauan,kab-halmahera-barat,kab-halmahera-selatan,kab-halmahera-tengah,kab-halmahera-timur,kab-halmahera-utara,kab-kepulauan-sula,kab-pulau-morotai,kab-pulau-taliabu,kota-jayapura,kab-biak-numfor,kab-jayapura,kab-keerom,kab-kepulauan-yapen,kab-mamberamo-raya,kab-sarmi,kab-supiori,kab-waropen,kab-fakfak,kab-kaimana,kab-manokwari,kab-manokwari-selatan,kab-pegunungan-arfak,kab-teluk-bintuni,kab-teluk-wondama,kab-asmat,kab-boven-digoel,kab-mappi,kab-merauke,kab-deiyai,kab-dogiyai,kab-intan-jaya,kab-mimika,kab-nabire,kab-paniai,kab-puncak,kab-puncak-jaya,kab-jayawijaya,kab-lanny-jaya,kab-mamberamo-tengah,kab-nduga,kab-pegunungan-bintang,kab-tolikara,kab-yahukimo,kab-yalimo,kota-sorong,kab-maybrat,kab-raja-ampat,kab-sorong,kab-sorong-selatan,kab-tambrauw',','))
  then return jsonb_build_object('status',400); end if;
 target:='https://jadwalsholat.nu.or.id/'||area||'/'||left(ym,4)||'/'||right(ym,2)::integer;
 begin
  select status,content into result from extensions.http_get(target);
  if result.status=404 then return jsonb_build_object('status',404); end if;
  if result.status<>200 or result.content is null or octet_length(result.content)>1500000
   then return jsonb_build_object('status',502); end if;
  return jsonb_build_object('status',200,'page',split_part(result.content,'</table>',1)||'</table>');
 exception when undefined_function or invalid_schema_name then
  return jsonb_build_object('status',501);
 when others then return jsonb_build_object('status',503);
 end;
end
$nu$;
revoke all on function public.bloom_jadwal(text,text,text) from public, anon, authenticated;
grant execute on function public.bloom_jadwal(text,text,text) to authenticated;
commit;
