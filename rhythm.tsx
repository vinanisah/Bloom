"use client";
import {useEffect,useState,useMemo,type FormEvent} from "react";
import {CalendarDays,Clock,CloudSun,MapPin,MoonStar,Settings2,Sunrise,BookOpen,Check} from "lucide-react";
import {fmt,move,from,dayKey,monthMove,matching,uid,taskKeys} from "./model";
import {worlds,lightNames,SignPicker,phaseFor,phenomena} from "./sky";
import {slug,scheduleURL} from './nu-data';
import {PlaceForm,NuStatus} from './nu-ui';
import nu from "./semarang.json";
import kab from "./kabupaten.json";
const h26="01-01 Tahun Baru|01-16 Isra Mikraj|02-16 +Imlek|02-17 Imlek|03-18 +Nyepi|03-19 Nyepi|03-20 +Idulfitri|03-21 Idulfitri|03-22 Idulfitri|03-23 +Idulfitri|03-24 +Idulfitri|04-03 Wafat Yesus Kristus|04-05 Paskah|05-01 Hari Buruh|05-14 Kenaikan Yesus Kristus|05-15 +Kenaikan Yesus Kristus|05-27 Iduladha|05-28 +Iduladha|05-31 Waisak|06-01 Hari Lahir Pancasila|06-16 Tahun Baru Islam|08-17 Kemerdekaan RI|08-25 Maulid Nabi|12-24 +Natal|12-25 Natal";
const h27="01-01 Tahun Baru|01-05 Isra Mikraj|02-05 +Imlek|02-06 Imlek|03-08 Nyepi|03-09 +Idulfitri|03-10 Idulfitri|03-11 Idulfitri|03-12 +Idulfitri|03-15 +Idulfitri|03-25 +Wafat Yesus Kristus|03-26 Wafat Yesus Kristus|03-28 Paskah|05-01 Hari Buruh|05-06 Kenaikan Yesus Kristus|05-17 Iduladha|05-18 +Iduladha|05-19 +Waisak|05-20 Waisak|06-01 Hari Lahir Pancasila|06-06 Tahun Baru Islam|08-15 Maulid Nabi|08-17 Kemerdekaan RI|12-24 +Natal|12-25 Natal|12-26 Isra Mikraj";
export const holidays:Record<string,string>=Object.fromEntries([h26,h27].flatMap((h,i)=>h.split("|").map(r=>[(2026+i)+"-"+r.slice(0,5),r.slice(6)])));
export const pad=(n:number)=>String(n).padStart(2,'0');
export const distance=(day:string,today:string)=>Math.round((Date.parse(day)-Date.parse(today))/86400000);
export const left=(n:number)=>n===0?"Hari ini":n>0?n+" hari lagi":(-n)+" hari lalu";
const label=(s:string)=>s?.replace(/^\+/,"Cuti · ");
const zones=["WIB","WITA","WIT"];
const source=(city:string,m:string)=>scheduleURL(slug(city),m.slice(0,7));
export function clock(d:any,time:Date,network?:any){
 const zone=+d["sky:zone"]||7,city=d["sky:city"]||"Kota Semarang",local=new Date(time.getTime()+zone*36e5).toISOString();
 const now=local.slice(11,16),today=local.slice(0,10),area=slug(city);
 function row(day:string):string[]{
  const table=d["table:"+area+":"+zone+":"+day.slice(0,7)]?.[day];
  if(table&&!d['automatic:'+area+':'+zone+':'+day.slice(0,7)])return table;
  const fresh=network?.cacheFor(day)?.rows?.[day];
  if(fresh)return fresh;
  return (zone!==7?[]:area==="kota-semarang"?(nu as any)[day]:area==="kab-semarang"?(kab as any)[day]:[])||[];
 }
 const t=row(today),tomorrow=move(today,1),flag=d["sky:light"]??-1;
 const marks=t.length?[t[1],t[2],...t.slice(4,8)]:["04:30","06:00","12:00","15:00","18:00","19:00"];
 const phase=flag>=0?flag:(marks.filter(x=>x<=now).length+5)%6;
 const index=[1,4,5,6,7].find(i=>t[i]>now);
 const next=index?{name:times[index],at:t[index],date:today}:row(tomorrow)[1]?{name:"Subuh besok",at:row(tomorrow)[1],date:tomorrow}:null;
 const season=d["sky:season"]===5?[4,4,1,1,1,2,2,2,3,3,3,4][+today.slice(5,7)-1]:d["sky:season"]||0;
 return {network,phase,today,now,zone,city,area,zoneName:zones[zone-7],row,next,season,manual:flag>=0,valid:!!t.length,world:d["sky:world"]??1};
}
const times=["Imsak","Subuh","Terbit","Duha","Zuhur","Asar","Magrib","Isya"];
export function parseMonthly(text:string,month:string){
 const rows:Record<string,string[]>={};
 for(const line of text.trim().split(/\r?\n/)){
  const hours=line.match(/(?:[01]\d|2[0-3])[:.][0-5]\d/g)?.map(h=>h.replace('.',':'));
  if(!hours?.length)continue;
  const prefix=line.split(/\d{2}[:.]\d{2}/)[0];
  const num=prefix.match(/\b\d{1,2}\b/);
  const stamped=prefix.match(/\b(?:19|20|21|22)\d{2}\b/);
  if(stamped&&stamped[0]!==month.slice(0,4))throw Error("Tahun jadwal tidak sesuai.");
  const mm=['januari','februari','maret','april','mei','juni','juli','agustus','september','oktober','november','desember'].findIndex(m=>prefix.toLowerCase().includes(m));
  if(mm>=0&&mm+1!==+month.slice(5))throw Error("Bulan jadwal tidak sesuai.");
  if(!num||hours.length!==8||hours.some((h,i)=>i>0&&h<=hours[i-1]))throw Error('Periksa tanggal dan delapan jam pada setiap baris.');
  const date=month+"-"+pad(+num[0]);
  if(rows[date]||dayKey(from(date))!==date)throw Error("Tanggal berulang atau tidak valid.");
  rows[date]=hours;
 }
 if(Object.keys(rows).length!==from(move(monthMove(month+"-01",1),-1)).getDate())throw Error('Salin satu bulan lengkap, satu baris untuk tiap tanggal.');
 return rows;
}
export function Area({d,put,sky,apply,day}:any){
 const [msg,say]=useState(""),[month,change]=useState(day.slice(0,7));
 useEffect(()=>{change(day.slice(0,7));say("")},[day,sky.area]);
 const [expanded,expand]=useState(false);
 const ref=sky.area+":"+sky.zone+":"+month;
 return <details className="bFold nuArea" onToggle={e=>expand(e.currentTarget.open)}><summary><MapPin/> {sky.city} · {sky.zoneName} · Ubah lokasi</summary>
 <div className="stack">
 {expanded&&<PlaceForm sky={sky} apply={apply}/>}
 <details className="nuAdvanced"><summary>Impor manual jika perlu</summary>
 <form className="stack" key={sky.area+month} onSubmit={e=>{e.preventDefault();try{const rows=parseMonthly(String(new FormData(e.currentTarget).get("rows")),month);apply({["table:"+ref]:rows,["automatic:"+ref]:null});say('Jadwal tersimpan untuk '+month)}catch(err:any){say(err.message)}}}>
 <label>Bulan jadwal<input required type="month" value={month} min="1900-01" max="2200-12" onChange={e=>{if(e.target.value)change(e.target.value)}}/></label>
 <div className="line wrap"><a href={source(sky.city,month)} target="_blank" rel="noreferrer">Jadwal wilayah</a><a href="https://jadwalsholat.nu.or.id/" target="_blank" rel="noreferrer">Cari kota di NU Online</a></div>
 <label>Tempel baris tanggal dan jam<textarea name="rows" rows={3} required placeholder="Tanggal, Imsak, Subuh, Terbit, Duha, Zuhur, Asar, Magrib, Isya"/></label>
 <small>Gunakan format HH:MM. Urutan jam harus sesuai tabel Masehi. Impor pribadi diprioritaskan untuk bulan tersebut.</small>
 <button className="btn">Impor satu bulan</button></form>
 {d["table:"+sky.area+":"+sky.zone+":"+month]&&<button className="link" onClick={()=>{if(confirm("Hapus jadwal impor bulan ini?")){put("table:"+sky.area+":"+sky.zone+":"+month,null);say("Jadwal impor dihapus.")}}}>Hapus jadwal impor</button>}
 <small role="status">{msg}</small></details></div></details>
}
export function SkyOptions(p:any){
 const {d,put,sky,go}=p;
 function select(k:string,options:string[],first:number){return <select value={d['sky:'+k]??first} onChange={e=>put('sky:'+k,+e.target.value)}>{options.map((x,i)=><option key={x} value={i}>{x}</option>)}</select>}
 return <div className="stack"><div className="fields"><label>Pemandangan{select('world',[...worlds,'Ilustrasi asli Bloom'],1)}</label><label>Suasana<select value={d['sky:light']??-1} onChange={e=>put('sky:light',+e.target.value)}><option value={-1}>Otomatis · waktu salat</option>{lightNames.map((x,i)=><option key={x} value={i}>{x}</option>)}</select></label></div>
 {sky.world===8?<small>Ilustrasi asli selalu tetap. Pilih pemandangan lain untuk perubahan langit otomatis.</small>:<><div className="fields"><label>Musim ilustrasi{select('season',['Asli','Semi','Panas','Gugur','Dingin','Otomatis · belahan utara'],0)}</label><SignPicker {...p}/></div>
 <label className="toggleCheck"><input type="checkbox" checked={!!d['sky:bunny']} onChange={()=>put('sky:bunny',!d['sky:bunny'])}/>Kelinci astronaut</label>
 <small>Langit otomatis mengikuti Subuh, terbit, Zuhur, Asar, Magrib, dan Isya di wilayah pilihan. Palet aplikasi tetap sesuai pilihanmu. Setiap agenda selesai menyalakan satu bintang.</small></>}
 <button className="link" onClick={()=>go(24)}>Buka atlas rasi dan fase Bulan</button><Area {...p}/></div>
}
export function DayBar(p:any){
 const {d,put,sky,open}=p;
 return <div className="dayBar"><button className="link" onClick={()=>open("sky")}><Settings2/>{worlds[sky.world]||"Bloom"} · {sky.world===8?'Tetap':(sky.manual?'':sky.valid?'Auto · ':'Jam lokal · ')+lightNames[sky.phase]}</button>
 <div className="skyToggles"><button aria-pressed={!sky.manual} onClick={()=>p.apply({'sky:light':-1,...sky.world===8?{'sky:world':1}:{}})}>Auto</button>{lightNames.map((n,i)=><button key={i} aria-label={n} title={n} aria-pressed={d['sky:light']===i} onClick={()=>{if(sky.world===8)put('sky:world',1);put('sky:light',i)}}>{['🌄','🌤️','☀️','🌇','🌆','🌙'][i]}</button>)}</div></div>
}
export function PrayerPanel(p:any){
 const {sky,d,day,full}=p,t=sky.row(day),next=sky.next;
 const current=sky.today===day,key=sky.area+':'+sky.zone+':'+day.slice(0,7),imported=d['table:'+key]&&!d['automatic:'+key];
 const hi=t[8]||((sky.zone===7&&(sky.area==='kota-semarang'||sky.area==='kab-semarang'))?(nu as any)[day]?.[8]:'')||'';
 const diff=next?Math.round((Date.parse(next.date+'T'+next.at+'Z')-Date.parse(sky.today+'T'+sky.now+'Z'))/60000):0;
 return <section className="card rhythm"><div className="line wrap"><h2><MoonStar/> {current&&t.length&&next?next.name+" "+next.at:"Waktu salat"}</h2><b>{current&&t.length&&next?(diff>=60?Math.floor(diff/60)+' jam ':'')+diff%60+' menit lagi':fmt(day,{day:"numeric",month:"short"})}</b></div>
 <small>{sky.city} · {sky.zoneName}{current?' · '+sky.now:''}{hi?' · '+hi+' (kalender NU)':''}</small>
 {t.length?<><div className="times">{[1,4,5,6,7].map(i=><div key={i} className={next&&current&&next.date===day&&t[i]===next.at?'up':''}>{times[i]}<b>{t[i]}</b></div>)}</div>
 <div className="line wrap"><small>Imsak {t[0]} · Terbit {t[2]} · Duha {t[3]}</small><a href={source(sky.city,day)} target="_blank" rel="noreferrer">{imported?'Impor pribadi · cek NU':'NU Online'}</a></div>
 {current&&!next&&<small>Jadwal besok belum tersedia.</small>}
 {hi.includes('Ramadhan')&&<div className="infobox">Buka puasa · {t[6]} {sky.zoneName}</div>}</>:<p className="hint">Langit otomatis memakai jam lokal untuk ilustrasi sampai jadwal tersedia. <a href={source(sky.city,day)} target="_blank" rel="noreferrer">Cek NU Online</a></p>}
 <NuStatus d={d} sky={sky} day={day}/>
 {d['table:'+key]&&<button className="link" onClick={()=>p.put('automatic:'+key,imported?true:null)} disabled={!!imported&&!sky.network.cacheFor(day)}>{imported?"Pakai jadwal otomatis bulan ini":"Pakai kembali impor pribadi"}</button>}
 <Area {...p}/>
 {!full&&<button className="link" onClick={()=>p.go(5,day)}>Buka ibadah harian</button>}</section>
}
export function Upcoming({today,go,d,put}:any){
 const events=Object.keys(holidays).filter(s=>s>=today).sort().slice(0,3);
 const personal=[...matching(d,'count:').map(k=>({...d[k],tab:25})),...matching(d,'project:').map(k=>({...d[k],tab:12,id:k.slice(8)})),...matching(d,'task:').map(k=>({...d[k],tab:1}))].filter(x=>x.date>=today&&!x.archived&&!x.done).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
 return <section className="card stack"><h2><CalendarDays/> Libur terdekat</h2><div className="bEvents">{events.map(date=><button key={date} className="bEvent" onClick={()=>go(1,date)}>
 <span className={holidays[date].startsWith('+')?'cutiTag':'redTag'}>{fmt(date,{day:'numeric',month:'short'})}</span>{label(holidays[date])}<small>{left(distance(date,today))}</small></button>)}
 {!events.length&&<small>Belum ada jadwal resmi berikutnya dalam Bloom.</small>}
 {personal.map((x:any,i:number)=><button className="bEvent" key={i} onClick={()=>{if(x.id&&x.tab===12)put("me:project",x.id);go(x.tab,x.date)}}><Clock/>{x.title}<small>{left(distance(x.date,today))}</small></button>)}</div>
 <button className="link" onClick={()=>go(1,today)}>Lihat kalender</button></section>
}
export const categories=["Pribadi","Belajar","Kerja","Spesial","Ibadah","Astronomi","Ulang tahun"];
export const eventTone=["#7e4aaf","#245da1","#246c50","#8c5e0c","#38716e","#5356a5","#af3d69"];
export function Special({date,astro}:any){
 const holiday=holidays[date],cal=(nu as any)[date]?.[8]||'';
 return <>{holiday&&<span className={holiday.startsWith('+')?'cutiTag':'redTag'}>{label(holiday)}</span>}
 {/^1 Ramadhan /.test(cal)&&<span className="cutiTag">☾ Awal Ramadan (perkiraan)</span>}
 {astro.map((x:any)=><span key={x.title} className="astroTag">✧ {x.title}</span>)}</>
}
export function Jump({cal,choose,view,setView,skyOn,toggle}:any){
 const y=cal.slice(0,4);
 return <div className="stack jump"><div className="line wrap"><div className="line"><select aria-label="Bulan" value={cal.slice(5,7)} onChange={e=>choose(y+'-'+e.target.value+'-01')}>{Array.from({length:12},(_,i)=><option value={pad(i+1)} key={i}>{fmt('2027-'+pad(i+1)+'-01',{month:'long'})}</option>)}</select>
 <select aria-label="Tahun" value={y} onChange={e=>choose(e.target.value+cal.slice(4,7)+'-01')}>{Array.from({length:301},(_,i)=><option key={i}>{1900+i}</option>)}</select></div>
 <div className="bTabs">{['Hari','Minggu','Bulan','Tahun'].map((s,i)=><button key={s} aria-pressed={view===i} onClick={()=>setView(i)}>{s}</button>)}</div></div>
 <div className="line wrap"><small><span className="redTag">Minggu / libur</span> <span className="cutiTag">Cuti bersama</span> {['2026','2027'].includes(y)?<a target="_blank" rel="noreferrer" href={y==='2027'?'https://data-jdih.menpan.go.id/dokumen/2026skb002.pdf':'https://kemenkopmk.go.id/node/5862'}>SKB {y}</a>:'Data libur tahun ini belum tersedia.'}</small>
 <label className="toggleCheck"><input type="checkbox" checked={skyOn} onChange={toggle}/>Langit</label></div></div>
}
export function OtherView({view,cal,choose,setView,past,d,astro,entry,extra,related}:any){
 const start=view===1?move(cal,-((from(cal).getDay()+6)%7)):cal;
 if(view===3)return <div className="months">{Array.from({length:12},(_,i)=>{
 const s=cal.slice(0,4)+'-'+pad(i+1)+'-01',m=s.slice(0,7);
 const items=Object.keys(d).filter(k=>d[k]?.date?.startsWith?.(m)&&(past?k.startsWith("moment:"):k.startsWith('task:')||k.startsWith('thesis:')&&!d[k].archived));
 return <button key={i} className="bYear" onClick={()=>{choose(s);setView(2)}}><b>{fmt(s,{month:'long'})}</b><small>{items.length+related.filter((r:any)=>r.date.startsWith(m)).length} {past?'momen':'agenda'}</small>{Object.keys(holidays).filter(x=>x.startsWith(m)).map(x=><span className={holidays[x][0]==='+'?'cutiTag':'redTag'} key={x}>{+x.slice(-2)} {label(holidays[x])}</span>)}</button>})}</div>
 return <div className="stack">{Array.from({length:view===1?7:1},(_,i)=>{
 const s=move(start,i),keys=past?matching(d,'moment:'+s+':'):taskKeys(d,s);
 return <div className="bDay" key={s}><button className={holidays[s]?.startsWith('+')?'cutiDay':holidays[s]||!from(s).getDay()?'redDay':'link'} onClick={()=>choose(s)}>{fmt(s,{weekday:"long",day:"numeric",month:"long"})}</button>
 <Special date={s} astro={astro.filter((x:any)=>x.date===s)}/>{extra(s)}{keys.map((k:string)=>entry(k,s))}
 {!keys.length&&!related.some((x:any)=>x.date===s)&&<small>Belum ada {past?'momen':'agenda'}.</small>}</div>})}</div>
}
export function Weather({sky}:any){
 const [result,set]=useState<any>(),[pending,wait]=useState(false);
 async function get(){
  wait(true);try{
   const q=sky.city.replace(/^(kota|kabupaten|kab)\s+/i,'');
   const search=async(url:string)=>{const r=await fetch(url,{signal:AbortSignal.timeout(12000),credentials:"omit",referrerPolicy:"no-referrer"});if(!r.ok)throw Error();return await r.json() as any};
   const loc=sky.area==='kab-semarang'?{name:'Ungaran',latitude:-7.14,longitude:110.405}:(await search('https://geocoding-api.open-meteo.com/v1/search?count=1&countryCode=ID&name='+encodeURIComponent(q))).results[0];
   const r=await search('https://api.open-meteo.com/v1/forecast?latitude='+loc.latitude+'&longitude='+loc.longitude+'&timezone=auto&forecast_days=2&daily=temperature_2m_min,temperature_2m_max,weather_code');
   set({city:loc.name,day:r.daily})
  }catch{set(false)}finally{wait(false)}
 }
 return <section className="card stack"><h2><CloudSun/> Cuaca {result?.city||sky.city}</h2>{result?.day?.time.map((s:string,i:number)=>{const n=result.day.weather_code[i];return <div className="line" key={s}>{fmt(s,{weekday:'short',day:'numeric',month:'short'})} · {n<2?'Cerah':n<4?'Berawan':n<50?'Kabut':n<60?'Gerimis':n>=95?'Badai petir':'Hujan'}<b>{Math.round(result.day.temperature_2m_min[i])}–{Math.round(result.day.temperature_2m_max[i])} °C</b></div>})}
 {result===false&&<small>Prakiraan belum tersedia. Periksa kota dan koneksi.</small>}
 <small>Ketuk untuk meminta prakiraan kota pilihan dari <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a>. Tanpa GPS.</small><button className="btn light" disabled={pending} onClick={get}>{pending?'Memuat…':result?'Perbarui':'Lihat prakiraan'}</button></section>
}

