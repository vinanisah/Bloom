"use client";
import {useState,useMemo,useRef,useEffect} from 'react';
import {LocateFixed,MapPin,RefreshCw,Check,Search} from 'lucide-react';
import {areas,known,locateRegion,regionIDs,slug,zoneText,monthsNeeded,validRequest,scheduleURL,verifyRows,type MonthRows,type RegionsMap} from './nu-data';
import {mapURL,creditURL,fetchNu} from './nu-client';
import {seal,unseal,type Session} from './session';


type Snap={time:number,rows:MonthRows};
type Cache=Record<string,Snap>;
const tz=(id:string)=>zoneText[areas[id][2]-7];
const week=7*86400000;
let geometry:Promise<RegionsMap>|null=null;
function boundaries():Promise<RegionsMap>{
 if(!geometry)geometry=fetch(mapURL,{credentials:'same-origin',signal:AbortSignal.timeout(18000)}).then(r=>{
   if(!r.ok)throw Error('map');
   return r.json() as Promise<RegionsMap>
 }).catch(e=>{geometry=null;throw e});
 return geometry
}
function usePlace(owner:string,ready:boolean){
 const localKey='bloom:follow:'+owner;
 const [follow,track]=useState(false),[here,update]=useState(''),[uncertain,check]=useState(''),[info,say]=useState(''),[busy,wait]=useState(false);
 const seq=useRef(0),last=useRef(0);
 useEffect(()=>{
  try{if(localStorage.getItem(localKey)==='yes')track(true)}catch{}
  return ()=>{seq.current++}
 },[localKey]);
 function reset(){
  seq.current++;track(false);update('');check('');wait(false);say('');
  try{localStorage.removeItem(localKey)}catch{}
 }
 async function locate(){
  const n=++seq.current;wait(true);check('');say('Mencari wilayah…');last.current=Date.now();
  try{
   if(!navigator.geolocation)throw Error('unsupported');
   const pos=await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:false,maximumAge:120000,timeout:14000}));
   if(n!==seq.current)return;
   const map=await boundaries();
   if(n!==seq.current)return;
   const result=locateRegion(map,pos.coords.latitude,pos.coords.longitude,pos.coords.accuracy);
   if(!result){update('');say('Wilayah belum bisa dipastikan. Pilih kota atau kabupaten di bawah.');return}
   if(result.uncertain){update('');check(result.id);say('Dekat batas wilayah atau lokasi kurang akurat. Pastikan wilayah sebelum memakai jadwal.');return}
   update(result.id);say('Lokasi perangkat · '+areas[result.id][0]);
  }catch(err:any){
   if(n!==seq.current)return;
   update('');
   say(err.code===1?'Izin lokasi belum diberikan. Pilih wilayah manual atau izinkan lokasi di pengaturan browser.':err.message==='unsupported'?'Lokasi tidak didukung browser ini. Pilih wilayah manual.':'Lokasi belum terbaca. Coba lagi atau pilih wilayah manual.')
  }finally{if(n===seq.current)wait(false)}
 }
 useEffect(()=>{
  if(!ready||!follow)return;
  const checkNow=()=>{if(!document.hidden&&Date.now()-last.current>=1800000)void locate()};
  checkNow();
  const timer=setInterval(checkNow,60000);
  document.addEventListener('visibilitychange',checkNow);
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',checkNow)}
 },[follow,ready]);
 function toggle(){
  if(follow)return reset();
  try{localStorage.setItem(localKey,'yes')}catch{}
  last.current=0;track(true)
 }
 function confirmArea(){if(uncertain){update(uncertain);check('');say('Wilayah dikonfirmasi · '+areas[uncertain][0])}}
 return {here,uncertain,info,follow,busy,locate,toggle,reset,confirmArea}
}

export function usePrayer(d:any,session:Session,current:Date|null,ready:boolean,selection:string){
 const place=usePlace(session.owner,ready);
 const manual=slug(d['sky:city']||'Kota Semarang'),id=place.here||manual;
 const zone=known(id)?areas[id][2]:+d['sky:zone']||7;
 const today=new Date((current?.getTime()||0)+zone*36e5).toISOString().slice(0,10);
 const list=monthsNeeded(today,selection||today).filter(m=>validRequest(id,m)).join(',');
 const [cache,save]=useState<Cache>({}),[loaded,done]=useState(false),[status,mark]=useState<Record<string,string>>({});
 const pending=useRef(new Map<string,AbortController>()),backoff=useRef<Record<string,number>>({}),state=useRef(cache);
 const storage='bloom:jadwal:'+session.owner,rev=useRef(0);
 useEffect(()=>{
  let active=true;
  (async()=>{
   try{
    const bytes=localStorage.getItem(storage);
    if(bytes?.startsWith('b4.')){
     const stored=JSON.parse(await unseal(session,storage,bytes)),good:Cache={};
     for(const [key,record] of Object.entries(stored) as [string,Snap][]){
      const [r,m]=key.split(':');
      if(validRequest(r,m)&&record.time<=Date.now()&&record.time>0)good[key]={time:record.time,rows:verifyRows(m,record.rows)}
     }
     if(active){state.current=good;save(good)}
    }
   }catch{}finally{if(active)done(true)}
  })();
  return ()=>{active=false;rev.current++;for(const ctrl of pending.current.values())ctrl.abort();pending.current.clear()}
 },[session,storage]);
 async function request(ym:string,force=false){
  if(!current||!ready||!loaded||!validRequest(id,ym))return;
  const key=id+':'+ym,old=state.current[key],stamp=Date.now();
  if(pending.current.has(key)||(!force&&(old&&stamp-old.time<week||stamp<(backoff.current[key]||0))))return;
  const ctrl=new AbortController();pending.current.set(key,ctrl);
  const set=(s:string)=>mark(all=>({...all,[key]:s}));
  const timeout=setTimeout(()=>ctrl.abort('timeout'),16500);
  set('loading');
  try{
   const rows=await fetchNu(session,id,ym,ctrl.signal);
   if(ctrl.signal.aborted)throw Error('network');
   const all={...state.current,[key]:{time:Date.now(),rows}};
   const fresh:Cache=Object.fromEntries(Object.entries(all).sort((a,b)=>b[1].time-a[1].time).slice(0,18));
   state.current=fresh;save(fresh);set('done');delete backoff.current[key];
   const previous=++rev.current;
   try{
    const bytes=await seal(session,storage,JSON.stringify(fresh));
    if(previous===rev.current&&!ctrl.signal.aborted)localStorage.setItem(storage,bytes)
   }catch{}
  }catch(err:any){
   if(ctrl.signal.aborted&&ctrl.signal.reason!=='timeout')return;
   const reason=['absent','setup','format'].includes(err.message)?err.message:'network';
   backoff.current[key]=Date.now()+(reason==='absent'?21600000:reason==='network'?300000:1800000);
   set(reason)
  }finally{
   clearTimeout(timeout);if(pending.current.get(key)===ctrl)pending.current.delete(key)
  }
 }
 useEffect(()=>{
  if(!ready||!loaded||!current||!list)return;
  const months=list.split(',');
  function check(){if(!document.hidden)for(const m of months)void request(m)}
  function reconnect(){for(const m of months)if(backoff.current[id+':'+m])delete backoff.current[id+':'+m];check()}
  const defer=setTimeout(check,350),timer=setInterval(check,60000);
  window.addEventListener('online',reconnect);document.addEventListener('visibilitychange',check);
  return ()=>{clearTimeout(defer);clearInterval(timer);window.removeEventListener('online',reconnect);document.removeEventListener('visibilitychange',check)}
 },[id,list,loaded,ready,!!current]);
 const cacheFor=(s:string)=>cache[id+':'+s.slice(0,7)];
 const statusFor=(s:string)=>!known(id)?'unknown':(status[id+':'+s.slice(0,7)]||(!cacheFor(s)?'loading':'done'));
 const active={...d,'sky:city':known(id)?areas[id][0]:d['sky:city'],'sky:zone':zone};
 return {active,place,cacheFor,statusFor,refresh:(s:string)=>request(s.slice(0,7),true)}
}

const errors:Record<string,string>={
 absent:'Jadwal bulan ini belum tersedia di NU Online. Bloom akan mengecek lagi.',
 setup:'Jadwal otomatis belum aktif di Supabase. Jalankan berkas jadwal-nu.sql dalam panduan satu kali.',
 network:'Belum dapat terhubung ke NU Online. Bloom akan mencoba lagi saat terhubung.',
 format:'Tabel dari NU Online belum bisa diverifikasi. Periksa tautan jadwal.',
 unknown:'Pilih nama wilayah dari daftar NU Online untuk memakai pembaruan otomatis.'
};
export function NuStatus({sky,day,d}:any){
 const {network,area,zone}=sky,latest=network.cacheFor(day),status=network.statusFor(day),busy=status==='loading',place=network.place;
 const stamp=area+':'+zone+':'+day.slice(0,7),manual=!!d['table:'+stamp]?.[day]&&!d['automatic:'+stamp];
 const text=manual?'Jadwal impor pribadi':latest?'NU Online · '+new Date(latest.time).toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'}):sky.row(day).length?'NU Online · jadwal bawaan':busy?'Mengambil jadwal…':'Jadwal belum tersedia';
 return <div className="nuStatus">
 <div className="line wrap"><small>{text}{busy&&sky.row(day).length>0?' · Memeriksa…':''}</small>
 {known(area)&&<button type="button" className="link" disabled={busy} onClick={()=>network.refresh(day)}><RefreshCw/>{errors[status]?'Coba lagi':'Perbarui'}</button>}</div>
 {errors[status]&&<small role="status">{errors[status]}{sky.row(day).length>0?' Jam yang tampil memakai data tersimpan untuk wilayah dan bulan ini.':''}</small>}
 {place.here&&<small>Lokasi perangkat{place.follow?' · otomatis':''}</small>}
 {!place.here&&(place.busy||place.info)&&<small>{place.info} Jadwal memakai {sky.city}.</small>}
 </div>
}
function score(id:string,query:string){
 const [name,province]=areas[id];
 const q=slug(query).replace(/-$/,''),text=slug(name),short=id.replace(/^(kota|kab)-/,'');
 if(!q)return 1;
 if(text===q||short===q)return 4;
 if(text.startsWith(q)||short.startsWith(q))return 3;
 return (text+'-'+slug(province)).includes(q)?2:0
}
export function PlaceForm({sky,apply}:any){
 const {place}=sky.network;
 const [query,search]=useState(''),[selected,pick]=useState(''),[saved,note]=useState('');
 const results=useMemo(()=>regionIDs.map(id=>({id,n:score(id,query)})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n||areas[a.id][0].localeCompare(areas[b.id][0],'id')),[query]);
 function choose(id:string){
  if(!known(id))return;
  place.reset();apply({'sky:city':areas[id][0],'sky:zone':areas[id][2]});search('');pick('');note('Tersimpan · '+areas[id][0]+' · '+tz(id))
 }
 const found=selected||(!query&&known(sky.area)?sky.area:results.length===1?results[0].id:'');
 return <div className="nuPick stack">
 <div className="nuGeo">
 <button type="button" className="btn light" disabled={place.busy} onClick={()=>{note('');void place.locate()}}><LocateFixed/>{place.busy?'Mencari lokasi…':'Gunakan lokasiku'}</button>
 <label className="toggleCheck"><input type="checkbox" checked={place.follow} onChange={()=>{note('');place.toggle()}}/>Ikuti lokasi di perangkat ini</label>
 <small>Dengan izinmu, Bloom mencocokkan posisi di browser. Koordinat tidak disimpan atau dikirim oleh Bloom. Mode ikuti mengecek saat dibuka dan setiap 30 menit saat aktif.</small>
 {place.info&&<p role="status">{place.info}</p>}
 {place.uncertain&&<button className="btn" onClick={place.confirmArea}>Pakai {areas[place.uncertain][0]}</button>}
 {place.here&&!place.follow&&<button className="link" onClick={()=>choose(place.here)}>Simpan {areas[place.here][0]} sebagai wilayah tetap</button>}
 </div>
 <form className="stack" onSubmit={e=>{e.preventDefault();if(found)choose(found)}}>
 <label><span><Search/> Cari kota atau kabupaten</span><input type="search" name="city" value={query} onChange={e=>{search(e.target.value);pick('');note('')}} maxLength={64} placeholder="Misalnya Semarang, Sleman, atau Makassar" autoComplete="off"/></label>
 <label>Pilih wilayah · {results.length} hasil<select aria-label="Pilih wilayah NU Online" value={found} onChange={e=>{pick(e.target.value);note('')}}>
 {!found&&<option value="">{results.length?'Pilih wilayah':'Wilayah belum ditemukan'}</option>}
 {results.map(({id})=><option key={id} value={id}>{areas[id][0]} · {areas[id][1]} · {tz(id)}</option>)}</select></label>
 {query&&!found&&results.length<9&&<div className="nuResults">{results.map(({id})=><button key={id} type="button" className="bEvent" onClick={()=>pick(id)}><MapPin/>{areas[id][0]}<small>{tz(id)}</small></button>)}</div>}
 {found&&<small>{areas[found][0]} · {areas[found][1]} · {tz(found)}</small>}
 <button className="btn" disabled={!found}><Check/>Simpan wilayah</button>
 {saved&&<small role="status">{saved}</small>}
 <small>Pilihan tetap tersinkron ke akun dan mematikan mode ikuti. Bloom mengambil jadwal sesuai wilayah dan bulan secara otomatis. Cocokkan dengan jadwal masjid setempat.</small></form>
 <small><a href={scheduleURL(sky.area,sky.today.slice(0,7))} target="_blank" rel="noreferrer">Jadwal NU Online</a> · <a href={creditURL} target="_blank" rel="noreferrer">Sumber peta</a></small>
 </div>
}
