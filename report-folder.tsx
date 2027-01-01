"use client";
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {FolderOpen,CloudCheck} from 'lucide-react';
import {Panel} from './collection';
import {makeArchive} from './transfer';
import {proof,type Session} from './session';
import type {Data} from './store';

type Directory=FileSystemDirectoryHandle&{queryPermission:(x:{mode:string})=>Promise<string>,requestPermission:(x:{mode:string})=>Promise<string>};
type Pair={sig:string,time:number};
type Connected={dir:Directory,key:CryptoKey,salt:string,journal:boolean,photos:boolean,last:(Pair|null)[],label:string};
type Props={session:Session,ok:boolean,today:string,data:Data,dreams:Data|null,open:()=>void,close:()=>void,opened:boolean};
const mode={mode:'readwrite'};
function device(scope:string,save?:Connected|null){
 return new Promise<Connected|null>((resolve,reject)=>{
  const request=indexedDB.open('bloom-backup-device',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('folders');
  request.onerror=()=>reject(request.error);
  request.onsuccess=()=>{
   const db=request.result;
   try{
    const tx=db.transaction('folders',save===undefined?'readonly':'readwrite'),table=tx.objectStore('folders');
    const op=save===undefined?table.get(scope):save===null?table.delete(scope):table.put(save,scope);
    tx.oncomplete=()=>{db.close();resolve(save===undefined?op.result||null:save)};
    tx.onabort=()=>{db.close();reject(tx.error)}
   }catch(e){db.close();reject(e)}
  }
 })
}
async function encryptOnly(pass:string,salt:string){
 const bits=await proof(pass,salt);
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(bits));
 return crypto.subtle.importKey("raw",hash,"AES-GCM",false,["encrypt"])
}
export function FolderBackup(props:Props){
 const {session,opened,open,close}=props;
 const supported=typeof window!=='undefined'&&'showDirectoryPicker' in window&&'indexedDB' in window;
 const scope=session.owner+':'+(typeof location==='undefined'?'':location.pathname).replace(/index\.html$/,'');
 const [connection,show]=useState<Connected|null>(null),[status,state]=useState('Nonaktif'),[message,say]=useState(''),[busy,wait]=useState(false);
 const next=useRef(0),active=useRef<Connected|null>(null),current=useRef(props),mounted=useRef(true),working=useRef(false),suspended=useRef(false);
 current.current=props;
 function connected(cfg:Connected|null){active.current=cfg;show(cfg);next.current=0;suspended.current=false}
 function pause(){suspended.current=true;state('Perlu izin');say('Izinkan kembali akses ke folder pilihanmu.')}
 async function tick(force=false){
  const cfg=active.current,{today,ok,data,dreams}=current.current;
  if(!cfg||!mounted.current||working.current||suspended.current||document.hidden||!ok||!force&&Date.now()<next.current)return;
  const full=!!dreams&&cfg.journal,idx=Number(full),prior=cfg.last[idx];
  if(!force&&prior&&Date.now()-prior.time<120000)return;
  working.current=true;
  const still=()=>mounted.current&&active.current===cfg&&!document.hidden&&current.current.ok&&(!full||!!current.current.dreams);
  try{
   const src=full?{...data,...dreams}:data;
   const raw=JSON.stringify([today,Object.keys(src).filter(k=>k!=='timer:active'&&src[k]!=null).sort().map(k=>[k,src[k]])]);
   const sig=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)))).join('.');
   if(!still())return;
   if(await cfg.dir.queryPermission(mode)!=='granted'){if(still())pause();return}
   if(!still())return;
   if(!force&&prior?.sig===sig){state('Aktif');return}
   state('Menyiapkan…');wait(true);
   const archive=await makeArchive(session,src,today,cfg.photos,cfg);
   if(!still())return;
   const name='Bloom-'+today+'-'+(full?'lengkap':'umum')+'-'+Date.now()+'-'+crypto.randomUUID().slice(0,8)+'.bloom';
   const dest=await cfg.dir.getFileHandle(name,{create:true});
   if(!still())return;
   const writer=await dest.createWritable();
   try{
    await writer.write(archive);
    if(!still()){await writer.abort();return}
    await writer.close()
   }catch(e){try{await writer.abort()}catch{}throw e}
   if(active.current!==cfg||!mounted.current)return;
   const now=Date.now();cfg.last[idx]={sig,time:now};cfg.label=new Date(now).toLocaleString('id-ID')+' · '+(full?'termasuk mimpi':'tanpa mimpi')+' · '+(cfg.photos?'dengan foto':'tanpa foto');
   state('Aktif');say('File sudah ditulis ke folder. Cek status unggah di aplikasi Drive.');
   try{await device(scope,cfg)}catch{say('File sudah ditulis. Status terakhir gagal disimpan di browser.')}
  }catch(err:any){
   if(!mounted.current||active.current!==cfg)return;
   if(err.name==='NotAllowedError'){pause();return}
   next.current=Date.now()+60000;state('Tertunda');
   say(err.message==='photos'||err.message==='large'?'Ukuran terlalu besar. Putuskan folder lalu sambungkan tanpa foto.':'Periksa koneksi, izin, dan ruang penyimpanan. Bloom akan mencoba lagi.')
  }finally{
   working.current=false;
   if(mounted.current){wait(false);state(old=>old==='Menyiapkan…'?'Aktif':old)}
  }
 }
 useEffect(()=>{
  if(!supported)return;
  let disposed=false;mounted.current=true;
  device(scope).then(async cfg=>{
   if(disposed||!cfg||active.current)return;
   connected(cfg);state('Aktif');
   if(await cfg.dir.queryPermission(mode)!=='granted'){if(!disposed&&active.current===cfg)pause();return}
   if(!disposed)void tick()
  }).catch(()=>{if(!disposed)say('Browser belum dapat membuka pilihan folder. Gunakan unduhan .bloom atau sambungkan kembali.')});
  const resume=()=>{if(!document.hidden){next.current=0;void tick()}};
  const timer=setInterval(()=>void tick(),12000);
  window.addEventListener('online',resume);document.addEventListener('visibilitychange',resume);
  return ()=>{disposed=true;mounted.current=false;active.current=null;clearInterval(timer);window.removeEventListener('online',resume);document.removeEventListener('visibilitychange',resume)}
 },[scope,supported]);
 useEffect(()=>{if(props.ok)void tick()},[props.ok,!!props.dreams]);
 async function setup(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(busy)return;
  const form=e.currentTarget,f=new FormData(form),pass=String(f.get('pass')||'');
  if(pass.trim().length<10||pass!==f.get('repeat'))return say('Ulangi sandi yang sama, minimal 10 karakter.');
  wait(true);say('');
  try{
   const dir:Directory=await (window as any).showDirectoryPicker({mode:'readwrite',id:'bloom-archive'});
   if(!mounted.current||!current.current.opened)return;
   const salt=crypto.randomUUID(),key=await encryptOnly(pass,salt);
   if(!mounted.current||!current.current.opened)return;
   const cfg={dir,salt,key,last:[null,null],label:'',photos:f.has('photos'),journal:f.has('journal')};
   await device(scope,cfg);
   if(!mounted.current)return;
   form.reset();connected(cfg);state('Aktif');say('Menunggu data tersinkron.');void tick(true)
  }catch(err:any){
   if(mounted.current)say(err?.name==='AbortError'?'Pemilihan dibatalkan.':'Folder belum bisa dipakai. Pilih folder pribadi yang dapat ditulis dari Chrome atau Edge di komputer.')
  }finally{if(mounted.current&&!working.current)wait(false)}
 }
 async function forget(){
  if(working.current)return;
  suspended.current=true;wait(true);
  try{await device(scope,null);connected(null);state('Nonaktif');say('Folder dilepas. File yang pernah dibuat tetap ada.')}
  catch{say('Belum berhasil menghapus izin yang diingat. Cabut izin folder di browser.')}
  finally{wait(false)}
 }
 async function resume(){
  if(!connection)return;
  try{
   if(await connection.dir.requestPermission(mode)!=='granted')return pause();
   suspended.current=false;state('Aktif');say('Izin diberikan.');void tick()
  }catch{pause()}
 }
 return <>
 {connection&&(status==='Perlu izin'||status==='Tertunda')&&<button className="backupState rpRetry" onClick={open}><FolderOpen/>Folder · {status}</button>}
 {opened&&<Panel title="Folder cadangan" close={close}>
 <div className="stack rpFolder">
 <div className="infobox"><strong><CloudCheck/> {status}{connection?' · '+connection.dir.name:''}</strong>
 <p>{connection?.label?'Terakhir ditulis '+connection.label:'Pilih folder pribadi di laptop. Untuk salinan di Google Drive, pilih folder yang sudah disinkronkan oleh Google Drive untuk desktop.'}</p></div>
 {connection?<><small>{connection.photos?'Dengan foto':'Tanpa foto'} · {connection.journal?'Mimpi ikut dalam salinan tersendiri saat jurnal terbuka.':'Tanpa mimpi.'}</small>
 {status==='Perlu izin'?<button className="btn" onClick={resume}>Izinkan folder lagi</button>:<button className="btn" disabled={busy||!props.ok} onClick={()=>void tick(true)}>{busy?'Menyiapkan…':props.ok?'Cadangkan ke folder sekarang':'Menunggu sinkronisasi'}</button>}
 <button className="btn light" disabled={busy} onClick={forget}>Hentikan & lupakan folder</button>
 </>:supported?<form className="stack" onSubmit={setup}>
 <label>Sandi khusus cadangan<input type="password" name="pass" minLength={10} maxLength={200} required autoComplete="new-password"/></label>
 <label>Ulangi sandi<input type="password" name="repeat" minLength={10} maxLength={200} required autoComplete="new-password"/></label>
 <label className="toggleCheck"><input name="photos" type="checkbox" defaultChecked/>Sertakan foto hingga total 36 MB</label>
 <label className="toggleCheck"><input name="journal" type="checkbox"/>Cadangkan mimpi saat jurnal dibuka</label>
 <small>Gunakan laptop pribadi. Browser mengingat folder dan kunci khusus untuk menulis cadangan. Simpan sandi terpisah untuk membuka file.</small>
 <button className="btn" disabled={busy}><FolderOpen/>Pilih folder & aktifkan</button></form>:<p>Browser ini belum mendukung izin folder. Buka Bloom di Chrome atau Edge pada laptop atau simpan file .bloom secara manual.</p>}
 {message&&<small role="status">{message}</small>}
 <small>Selama Bloom terbuka dan aktif, perubahan yang sudah tersinkron menghasilkan file .bloom baru dengan jeda minimal dua menit per jenis. Sambungan dilanjutkan setelah masuk lagi di browser yang sama jika izin tersedia. File lama tetap ada, jadi cek ruang penyimpanan.</small>
 <small>Unggahan ke cloud mengikuti pengaturan aplikasi Drive di laptop. Surat yang belum bisa dibuka tetap di akun asal.</small>
 <button className="link" onClick={close}>Selesai</button>
 </div></Panel>}
 </>
}
