import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import assert from 'node:assert/strict';
const db=new PGlite();
const a=crypto.randomUUID(),b=crypto.randomUUID();
await db.exec(`create role anon;create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key);
 insert into auth.users(id) values ('${a}'),('${b}');
 create function auth.uid() returns uuid language sql as $$select current_setting('bloom.test_uid')::uuid$$;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean);
 create table storage.objects(bucket_id text,name text);
 create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;
 alter table storage.objects enable row level security;
 grant usage on schema storage,auth to authenticated;
 grant select,insert,delete on storage.objects to authenticated;`);
const sql=await readFile("supabase/setup.sql","utf8");
await db.exec(sql);await db.exec(sql);
const as=async user=>db.exec("set role authenticated;set bloom.test_uid='"+user+"';");
await as(a);
await assert.rejects(db.query('select * from bloom_private.accounts'));
await db.exec("insert into storage.objects values('bloom-photos','"+a+"/foo');");
await as(b);
assert.equal((await db.query('select * from storage.objects')).rows.length,0);
await assert.rejects(db.exec("insert into storage.objects values('bloom-photos','"+a+"/bar');"));
await db.exec("set role anon;");
await assert.rejects(db.query("select public.bloom_api('access_get','','{}'::jsonb)"));
await as(a);
const rpc=async(name,{action,token,payload})=>({data:(await db.query("select public.bloom_api($1,$2,$3::jsonb) as res",[action,token,JSON.stringify(payload)])).rows[0].res});
const objects=new Map();
globalThis.dbMock={rpc,storage:{from:()=>({
 upload:async(k,v)=>{objects.set(k,v);return {}},download:async k=>({data:objects.get(k)}),remove:async([k])=>{objects.delete(k);return {}}
})}};
globalThis.BLOOM_CONFIG={supabaseUrl:'https://example.supabase.co',publishableKey:"sb_publishable_test"};
const bundle=await build({stdin:{contents:'export * from "./app/session";export * from "./app/bridge";export * from "./app/model"; export {unpack} from "./app/restore";export {makeArchive} from "./app/transfer";export {sendFile} from "./app/auto";',resolveDir:process.cwd()},jsx:"automatic",bundle:true,write:false,platform:"node",format:"esm",plugins:[{name:"mock",setup(ctx){
 ctx.onResolve({filter:/^@supabase/},()=>({path:"mock",namespace:"mock"}));ctx.onLoad({filter:/.*/,namespace:"mock"},()=>({contents:"export const createClient=()=>globalThis.dbMock"}))
}}]});
const x=await import("data:text/javascript;base64,"+Buffer.from(bundle.outputFiles[0].contents).toString("base64"));
const info=()=>x.remote('/api/access').then(r=>r.json());
assert.deepEqual(await info(),{owner:a,salt:""});
const salt=crypto.randomUUID(),proof=await x.proof(crypto.randomUUID(),salt);
const {recovery}=await x.access(a,{mode:"create",salt,nextProof:proof});
await assert.rejects(x.access(a,{mode:"login",proof:'wrong'}));
const open=async(parent)=>{let s=await x.access(a,{mode:parent?"dream":"login",proof},parent);return {owner:a,key:await x.makeKey(s.secret),token:s.token,dream:!!parent,exit(){}}};
const s=await open(),v=await open(s),s2=await open();
const lookup=async (ticket,area,ym)=>(await db.query('select public.bloom_jadwal($1,$2,$3) as r',[ticket,area,ym])).rows[0].r;
assert.equal((await lookup(s.token,'kota-semarang','2027-01')).status,501);
await db.exec("reset role");
await db.exec(await readFile("supabase/jadwal-nu.sql","utf8"));
await db.exec("create schema if not exists extensions; create or replace function extensions.http_get(target text) returns table(status integer,content text) language sql as $$select 200, target||'</table>ignored' $$;");
await as(a);
assert.deepEqual(await lookup(s.token,'kota-semarang','2027-01'),{status:200,page:'https://jadwalsholat.nu.or.id/kota-semarang/2027/1</table>'});
assert.equal((await lookup(v.token,'kota-semarang','2027-01')).status,403);
assert.equal((await lookup(s.token,'wilayah-lain','2027-01')).status,400);
assert.equal((await lookup(s.token,'kota-semarang','2027-13')).status,400);
await as(b);
assert.equal((await lookup(s.token,'kota-semarang','2027-01')).status,403);
await as(a);
console.log("PASS SQL jadwal, upgrade, allowlist, month, session, owner and URL");

const post=(s,field,value,base=0)=>x.call(s,"/api/plan",{method:"POST",body:JSON.stringify({account:a,field,val:JSON.stringify(value),base})});
const get=s=>x.call(s,"/api/plan?after=0"+(s.dream?"&dream=1":"")).then(r=>r.json());
const d={"owed:1":{id:"1",qty:3,priority:false,i:0,day:"2026-12-02",created:2},"owed:2":{id:"2",qty:1,priority:true,i:0,day:"2026-12-04",created:3},"qada:q":{id:"q",i:0,day:"2026-12-01",qty:1,created:1}};
for(const [k,value] of Object.entries(d))assert.equal((await post(s,k,value)).status,200);
assert.equal((await post(v,"dream:x","bulan")).status,200);
assert.equal((await get(v)).rows.length,1);
assert.equal((await post(s,"dream:x","akses")).status,401);
assert.equal((await x.call(s,"/api/plan?dream=1")).status,401);
assert.equal((await post(s2,"owed:2",{})).status,409);
const entries=(await get(s2)).rows;
assert.equal(entries.length,3);
const data=Object.fromEntries(entries.map(r=>[r.field,JSON.parse(r.val)]));
assert.equal(x.prayerDues(data).total,4);assert.equal(x.prayerDues(data).next(0,"2026-12-03").id,"1");
assert.equal(x.prayerDues(data).next(0,"2026-12-06").id,"2");
data["qada:new"]={id:"new",qty:1,day:"2026-12-08",i:0,created:4,due:"2"};
assert.equal(x.prayerDues(data).priority,0);assert.equal(x.prayerDues(data).total,3);
delete data["qada:new"];assert.equal(x.prayerDues(data).total,4);
const title="surat",id=crypto.randomUUID(),path="/api/photo?id="+id;
assert.equal((await x.call(s,"/api/letters",{method:"POST",body:JSON.stringify({id,title,body:"tes",opens:"2199-12-01"})})).status,200);
const l=(await (await x.call(s2,"/api/letters")).json()).letters[0];
assert.equal(l.body,null);assert.equal(l.title,title);
assert.equal((await x.call(s,path,{method:"POST",body:new Blob(["contoh"])})).status,200);
assert.notEqual(await [...objects.values()][0].text(),"contoh");
assert.equal(await (await x.call(s2,path)).text(),"contoh");
await as(b);
assert.equal((await x.call(s,"/api/plan")).status,401);
assert.deepEqual(await info(),{owner:b,salt:""});
await as(a);
await x.access(a,{mode:"lock"},s);
assert.equal((await x.call(v,"/api/plan?dream=1")).status,401);
await x.access(a,{mode:"recover",salt:crypto.randomUUID(),code:recovery,nextProof:proof});
assert.equal((await x.call(s2,"/api/plan")).status,401);
const next=await open();assert.equal((await get(next)).rows.length,3);
assert.equal(await (await x.call(next,path)).text(),"contoh");
for(let i=0;i<5;i++)await assert.rejects(x.access(a,{mode:"login",proof:'wrong'}),/tidak cocok/);
await assert.rejects(x.access(a,{mode:"login",proof}),/satu menit/);
const backupKey=crypto.randomUUID(),backupSalt=crypto.randomUUID();
const doc={type:"bloom-backup-v1",salt:backupSalt,payload:await x.seal({...s,key:await x.makeKey(await x.proof(backupKey,backupSalt))},"bloom-backup-v1",JSON.stringify({
 data:{...d,"dream:2026-12-12":"bulan",["memory:"+id]:{title:"contoh",photo:id}},
 pictures:{[id]:"/9j/2Q=="},today:"2026-12-20"
}))};
const makeFile=()=>new File([JSON.stringify(doc)],"contoh.bloom");
const restored=await x.unpack(makeFile(),backupKey,next);
assert.equal(restored.data["dream:2026-12-12"],"bulan");
assert.equal(x.prayerDues(restored.data).total,4);
assert.equal(restored.pictures[id],"/9j/2Q==");
await assert.rejects(x.unpack(makeFile(),"wrong",next));
console.log("PASS encrypted backup, pictures, dreams, debts and incorrect password.");
console.log("PASS PostgreSQL, RPC, permissions, scopes, lock, recovery, throttling, photos, letters, conflicts, cross-client sync, priority and undo.");
const evolved={
 'project:petasa':{title:'Proyek pilihan',groups:['Awal','Akhir'],label:'Catatan'},
 'word:2027':'Rimbun','word:2028':'Damai','sky:sign':'Ori','me:theme':15,
 'trail:0:2008-01-01':{key:'life:contoh'},'trail:1:2025-06-01':{hidden:true},
 'trail:view':{unit:0,view:{unit:0,start:'2006-01-01',end:'2010-01-01',anchor:'2008-01-01',custom:true}},
 'life:contoh':{date:'2008',title:'Hari kecil'},'count:contoh':{date:'2027-01-01',title:'Ujian'},
 'wish:buku':{title:'Buku',price:42000},'session:satu':{seconds:600,date:'2027-01-01'}
};
for(const [k,val] of Object.entries(evolved))assert.equal((await post(next,k,val)).status,200);
const recovered=Object.fromEntries((await get(next)).rows.map(r=>[r.field,JSON.parse(r.val)]));
for(const [k,val] of Object.entries(evolved))assert.deepEqual(recovered[k],val);
const bytes=await x.makeArchive(next,{...evolved,'timer:active':{remaining:43}},'2027-01-01',true,{salt:backupSalt,key:await x.makeKey(await x.proof(backupKey,backupSalt))});
const snap=await x.unpack(bytes,backupKey,next);
assert.deepEqual(snap.data,evolved);
assert(!(await bytes.text()).includes("Hari kecil"));
let transfers=0;
const google='https://www.googleapis.com',signal=new AbortController().signal;
globalThis.fetch=async(url,opt)=>{
 transfers++;
 assert.equal(new URL(url).origin,google);
 if(opt.method==='POST')return new Response(null,{headers:{Location:google+'/upload/example'}});
 assert.equal(opt.method,'PUT');assert.equal(opt.body,bytes);return Response.json({id:"test"})
};
await x.sendFile(bytes,"contoh.bloom","simulation-only",signal);
assert.equal(transfers,2);
globalThis.fetch=async()=>new Response(null,{status:401});await assert.rejects(x.sendFile(bytes,'contoh.bloom','',signal),/expired/);
globalThis.fetch=async()=>new Response(null,{headers:{Location:'https://other.invalid/unused'}});await assert.rejects(x.sendFile(bytes,'contoh.bloom','',signal),/offline/);
console.log('PASS new fields, sealed letter exclusion, archive restoration and mocked Drive success and errors.');

await db.close();
