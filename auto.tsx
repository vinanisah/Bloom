import {useRef,useEffect,useState,type FormEvent} from 'react';
import {CloudCheck} from 'lucide-react';
import {driveId} from './bridge';
import {proof,makeKey,type Session} from './session';
import {Panel} from './collection';
import {makeArchive} from './transfer';
import type {Data} from './store';

type Permit={token:string,expires:number};
type Options=Permit&{salt:string,key:CryptoKey,photos:boolean,journal:boolean};
type Props={session:Session,data:Data,dreams:Data|null,today:string,ok:boolean,opened:boolean,open:()=>void,close:()=>void};
const available=/^[\w-]+\.apps\.googleusercontent\.com$/.test(driveId);

function authorize(signal:AbortSignal):Promise<Permit>{
 return new Promise((resolve,reject)=>{
  const popup=window.open('./izin-drive.html','_blank','popup,width=490,height=570');
  if(!popup)return reject(Error('blocked'));
  const ports=new MessageChannel();
  const done=()=>{clearInterval(check);window.removeEventListener('message',ready);signal.removeEventListener('abort',cancel);ports.port1.close();if(!popup.closed)popup.close()};
  const cancel=()=>{done();reject(Error('cancel'))};
  function ready(e:MessageEvent){
   if(e.source!==popup||e.origin!==location.origin||e.data!=='bloom-drive-ready')return;
   window.removeEventListener('message',ready);
   popup!.postMessage('bloom-drive-port',location.origin,[ports.port2]);
  }
  const start=Date.now();
  const check=setInterval(()=>{if(popup.closed||Date.now()-start>180000)cancel()},1200);
  ports.port1.onmessage=e=>{
    const {token,ttl}=e.data||{};
    if(typeof token!=='string'||!token||!(ttl>30))return cancel();
    done();resolve({token,expires:Date.now()+(Math.min(3600,ttl)-25)*1000})
  };
  signal.addEventListener('abort',cancel);window.addEventListener('message',ready)
 })
}

export async function sendFile(file:Blob,name:string,token:string,signal:AbortSignal){
 const endpoint='https://www.googleapis.com',auth={Authorization:'Bearer '+token};
 const a=await fetch(endpoint+'/upload/drive/v3/files?uploadType=resumable&fields=id,name',{method:'POST',redirect:'error',signal,headers:{...auth,'Content-Type':'application/json; charset=UTF-8','X-Upload-Content-Type':'application/octet-stream','X-Upload-Content-Length':String(file.size)},body:JSON.stringify({name,mimeType:"application/octet-stream"})});
 const target=a.headers.get('location');
 if(a.status===401)throw Error('expired');
 if(!a.ok||!target||new URL(target).origin!==endpoint)throw Error('offline');
 const b=await fetch(target,{method:'PUT',redirect:'error',signal,headers:{...auth,'Content-Type':'application/octet-stream'},body:file});
 if(b.status===401)throw Error('expired');
 if(!b.ok||!(await b.json()).id)throw Error('offline')
}

export function AutoBackup(props:Props){
 const {session,opened,open,close}=props;
 const key='bloom:last-auto:'+session.owner;
 const [last,stamp]=useState(()=>{try{return localStorage.getItem(key)||''}catch{return ''}});
 const [state,set]=useState('Nonaktif'),[message,say]=useState(''),[pending,wait]=useState(false);
 const permit=useRef<Options|null>(null),handle=useRef<AbortController|null>(null),busy=useRef(false),failed=useRef(false);
 const saved=useRef(['','']),due=useRef([0,0]),latest=useRef(props),wasFull=useRef(false);
 latest.current=props;
 function stop(label='Nonaktif'){
  permit.current=null;handle.current?.abort();handle.current=null;failed.current=false;
  set(label);wait(false);say('');saved.current=['',''];due.current=[0,0]
 }
 async function connect(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(pending)return;
  const form=e.currentTarget,f=new FormData(form),pass=String(f.get('pass')||'');
  if(pass.trim().length<10||pass!==f.get('repeat'))return say('Ulangi sandi yang sama, minimal 10 karakter.');
  const ctrl=new AbortController();handle.current=ctrl;
  wait(true);say('Selesaikan izin Google di jendela yang terbuka.');
  try{
   const access=authorize(ctrl.signal);
   const salt=crypto.randomUUID();
   const [oauth,secret]=await Promise.all([access,proof(pass,salt).then(makeKey)]);
   if(ctrl.signal.aborted)return;
   form.reset();
   permit.current={...oauth,key:secret,salt,journal:f.has('journal'),photos:f.has('photos')};
   set('Aktif');say('Menunggu data tersinkron.');wait(false);void tick(true)
  }catch(err:any){
   if(!ctrl.signal.aborted){stop();say(err?.message==='blocked'?'Izinkan pop-up untuk situs Bloom lalu coba lagi.':'Belum mendapat izin Google. Coba lagi saat siap.')}
  }
 }
 async function tick(force=false){
  const auth=permit.current,ctrl=handle.current;
  if(!auth||!ctrl||busy.current)return;
  if(Date.now()>=auth.expires)return stop('Izin habis · hubungkan lagi');
  const {data,dreams,today,ok}=latest.current;
  if(!ok||document.hidden||failed.current&&!force)return;
  const full=!!dreams&&auth.journal,idx=Number(full);
  if(!force&&Date.now()<due.current[idx])return;
  busy.current=true;
  const canSend=()=>permit.current===auth&&!ctrl.signal.aborted&&!document.hidden&&latest.current.ok&&(!full||!!latest.current.dreams);
  try{
   const source=full?{...data,...dreams}:data;
   const sig=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([today,source]))))).join('.');
   if(!canSend()||!force&&saved.current[idx]===sig)return;
   failed.current=false;set('Menyiapkan…');say('Membuat salinan terenkripsi.');
   const file=await makeArchive(session,source,today,auth.photos,auth);
   if(!canSend()){if(permit.current===auth){set('Aktif');say('Cadangan tertunda sampai data siap dan terbuka.')}return}
   const name='Bloom-'+today+'-'+(full?'lengkap':'umum')+'-'+Date.now()+'.bloom';
   await sendFile(file,name,auth.token,ctrl.signal);
   if(permit.current!==auth)return;
   saved.current[idx]=sig;due.current[idx]=Date.now()+120000;
   const text=new Date().toLocaleString('id-ID')+' · '+(full?'termasuk mimpi':'tanpa mimpi')+(auth.photos?' · dengan foto':' · tanpa foto');
   try{localStorage.setItem(key,text)}catch{}
   stamp(text);set('Aktif');say('Tersimpan di Drive Saya.')
  }catch(err:any){
   if(permit.current!==auth)return;
   if(err.message==='expired')return stop('Izin habis · hubungkan lagi');
   failed.current=true;set('Perlu dicoba lagi');
   say(err.message==='photos'?'Foto melebihi 36 MB. Hentikan dan mulai lagi tanpa foto.':err.message==='large'?'Arsip lebih dari 100 MB. Coba lagi tanpa foto.':'Cadangan belum terkirim. Periksa internet, ruang Drive dan izin akun.')
  }finally{busy.current=false}
 }
 useEffect(()=>{
  const retry=()=>{if(permit.current){failed.current=false;void tick()}};
  window.addEventListener("online",retry);
  const timer=setInterval(()=>void tick(),5000);
  return ()=>{window.removeEventListener("online",retry);clearInterval(timer);handle.current?.abort();permit.current=null}
 },[]);
 useEffect(()=>{
  const full=!!props.dreams;
  if(full&&!wasFull.current&&permit.current?.journal)void tick();
  wasFull.current=full
 },[!!props.dreams,props.ok]);
 const active=permit.current;
 return <>
 {state!=='Nonaktif'&&<button className="backupState" onClick={open}><CloudCheck/>Drive · {state}</button>}
 {opened&&<Panel title="Cadangan otomatis" close={()=>{if(pending)stop();close()}}>
 <div className="stack"><b>Google Drive · {state}</b><small>Terakhir di browser ini · {last||'Belum ada'}</small>
 <p>Bloom menyimpan file .bloom baru saat terhubung, lalu saat ada perubahan yang tersinkron. Jarak minimal dua menit per jenis salinan. Salinan lama tetap ada.</p>
 {active?<><p>{active.photos?'Dengan foto':'Tanpa foto'} · {active.journal?'File tambahan termasuk mimpi hanya saat jurnal dibuka.':'Tanpa jurnal mimpi.'}</p>
 <button className="btn" disabled={!props.ok||busy.current} onClick={()=>void tick(true)}>{!props.ok?'Menunggu sinkronisasi':failed.current?'Coba lagi':'Cadangkan sekarang'}</button>
 <button className="btn light" onClick={()=>stop()}>Hentikan cadangan otomatis</button></>:!available?<p>Isi Google Client ID di config.js sesuai <a href="./MULAI-DI-SINI.html#drive" target="_blank" rel="noreferrer">panduan Drive</a>. Kamu tetap bisa mengunduh cadangan .bloom.</p>:
 <form className="stack" onSubmit={connect}>
 <label>Sandi khusus cadangan<input required name="pass" type="password" minLength={10} maxLength={200} autoComplete="new-password"/></label>
 <label>Ulangi sandi<input required name="repeat" type="password" minLength={10} maxLength={200} autoComplete="new-password"/></label>
 <label className="toggleCheck"><input type="checkbox" name="photos" defaultChecked/>Sertakan foto hingga total 36 MB</label>
 <label className="toggleCheck"><input type="checkbox" name="journal"/>Buat juga salinan dengan mimpi saat aku membuka jurnal</label>
 <small>Simpan sandi terpisah. Sandi cadangan tidak bisa dipulihkan. Surat tersegel menunggu tanggal bukanya.</small>
 <button className="btn" disabled={pending}>{pending?'Menunggu Google…':'Izinkan dan mulai untuk sesi ini'}</button>
 {pending&&<button type="button" className="link" onClick={()=>stop()}>Batal</button>}</form>}
 <p role="status">{message}</p>
 <small>Hanya saat Bloom aktif dan terbuka. Token Google dan kunci cadangan hanya untuk sesi ini. Setelah Bloom terkunci, dimuat ulang, atau izin kedaluwarsa, hubungkan lagi. Mimpi tetap terkunci sampai kamu memasukkan sandi Bloom. Cek ruang Drive secara berkala.</small>
 <button className="btn light" onClick={close} disabled={pending}>Selesai</button>
 </div></Panel>}
 </>
}
