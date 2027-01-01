import {type FormEvent,useState,useEffect,useRef} from "react";
import {Upload} from "lucide-react";
import {proof,makeKey,unseal,call,type Session} from "./session";
import type {Data} from "./store";

const validId=(id:unknown)=>typeof id==="string"&&/^[0-9a-f-]{36}$/.test(id);
export async function unpack(file:File,pass:string,session:Session){
 if(file.size>100000000)throw Error();
 const x=JSON.parse(await file.text());
 if(x.type!=="bloom-backup-v1"||!validId(x.salt)||typeof x.payload!=="string"||!x.payload.startsWith("b4."))throw Error();
 const key=await makeKey(await proof(pass,x.salt));
 const {data,pictures,today}=JSON.parse(await unseal({...session,key},x.type,x.payload));
 if(!data||!pictures||typeof data!=="object"||Array.isArray(data)||typeof pictures!=="object"||Array.isArray(pictures))throw Error();
 if(typeof today!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(today))throw Error();
 for(const [k,v] of Object.entries(data) as [string,any][]){
   if(!/^[a-z]+:[a-zA-Z0-9_:.-]{1,120}$/.test(k)||v==null||JSON.stringify(v).length>300000)throw Error();
   if(v.photo&&!validId(v.photo))throw Error();
   if(k.startsWith("archive:")&&(!validId(v.id)||v.id!==k.slice(8)||typeof v.body!=="string"||v.opens>today))throw Error();
 }
 for(const [id,b] of Object.entries(pictures))if(!validId(id)||typeof b!=="string"||!b.startsWith("/9j/")||b.length>8000000)throw Error();
 return {data,pictures,today};
}
export function Restore({session,file,d,apply,ok}:{session:Session,file:File,d:Data,apply:(p:Data)=>void,ok:boolean}){
 const [busy,wait]=useState(false),[message,say]=useState(""),[archive,set]=useState<Awaited<ReturnType<typeof unpack>>>();
 const active=useRef(true);useEffect(()=>{active.current=true;return ()=>{active.current=false}},[]);
 async function read(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(busy)return;
   const pass=String(new FormData(e.currentTarget).get("pass")||"");
   wait(true);say("Membuka cadangan…");
   try{const doc=await unpack(file,pass,session);if(active.current){set(doc);say("")}}
   catch{say("Tidak bisa dibuka. Periksa sandi cadangan dan pastikan file .bloom masih utuh.")}
   finally{wait(false)}
 }
 if(!archive)return <form className="stack" onSubmit={read}>
   <p>{file.name}</p><label>Sandi khusus cadangan<input name="pass" autoComplete="off" type="password" required maxLength={200}/></label>
   <small>Gunakan file .bloom milikmu sendiri. Periksa ringkasannya sebelum mengimpor.</small>
   <button className="btn" disabled={busy}>Buka cadangan</button><p role="status">{message}</p>
 </form>;
 const {data,pictures,today}=archive,keys=Object.keys(data);
 const fresh=keys.filter(k=>!Object.hasOwn(d,k));
 const missing=fresh.filter(k=>data[k]?.photo&&!pictures[data[k].photo]).length;
 async function merge(){
   if(!ok||!active.current||busy||!fresh.length)return;
   const patch:Data={},refs=new Map<string,string>(),sent:string[]=[];
   wait(true);
   try{
     for(const k of fresh){
       const v=data[k];patch[k]=v;
       if(!v.photo)continue;
       if(!pictures[v.photo]){patch[k]={...v,photo:undefined};continue}
       if(!refs.has(v.photo)){
         say("Memindahkan foto "+(refs.size+1)+"…");
         const id=crypto.randomUUID(),blob=new Blob([Uint8Array.from(atob(pictures[v.photo]),c=>c.charCodeAt(0))],{type:"image/jpeg"});
         if(!active.current)throw Error();
         const res=await call(session,"/api/photo?id="+id,{method:"POST",body:blob});
         if(!res.ok)throw Error();
         sent.push(id);refs.set(v.photo,id);
       }
       patch[k]={...v,photo:refs.get(v.photo)};
     }
     if(!active.current)throw Error();
     apply(patch);say("Impor dimulai. Tunggu hingga Tersinkron sebelum menutup halaman.");
   }catch{
     await Promise.allSettled(sent.map(id=>call(session,"/api/photo?id="+id,{method:"DELETE"})));
     say("Impor terhenti. Cek koneksi dan ruang foto di Supabase, lalu coba lagi.");
   }finally{wait(false)}
 }
 return <div className="stack"><p>Cadangan {today} berisi {keys.length} entri dan {Object.keys(pictures).length} foto.</p>
   <b>{fresh.length} entri baru · {keys.length-fresh.length} dilewati</b>
   <p>Isi yang sudah ada, termasuk entri yang pernah dihapus, tidak ditimpa. Surat tersegel tetap di situs asal.</p>
   {missing>0&&<p>Ada {missing} entri tanpa file foto. Hanya teksnya yang akan dipindahkan.</p>}
   <button className="btn" disabled={!ok||!fresh.length||busy} onClick={merge}><Upload/>{busy?"Memproses…":!ok?"Menunggu sinkronisasi…":"Impor entri baru"}</button>
   <p role="status">{message}</p></div>
}
