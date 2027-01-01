"use client";
import {FormEvent,useState} from "react";
import {Download,LockKeyhole} from "lucide-react";
import {Session,makeKey,seal,proof,call} from "./session";
import type {Data} from "./store";
export async function makeArchive(session:Session,d:Data,today:string,photos:boolean,credentials:{salt:string,key:CryptoKey},say:(msg:string)=>void=()=>{}){
     const res=await call(session,"/api/letters");
     if(!res.ok)throw Error();
     const {letters}=await res.json() as any;
     const data:Data={},pictures:Record<string,string>={};
     for(const [k,v] of Object.entries(d))if(v!=null&&k!=="timer:active")data[k]=v;
     for(const l of letters)if(l.body)data["archive:"+l.id]=l;
     const ids=[...new Set<string>(Object.values(data).map(x=>x?.photo).filter(Boolean))];
     let total=0;
     if(photos)for(const id of ids){
       say("Menyiapkan foto "+(Object.keys(pictures).length+1)+" dari "+ids.length+"…");
       const r=await call(session,"/api/photo?id="+encodeURIComponent(id));
       if(!r.ok)throw Error();
       const bytes=new Uint8Array(await r.arrayBuffer());total+=bytes.byteLength;
       if(total>36000000)throw Error("photos");
       let str="";for(let i=0;i<bytes.length;i+=16384)str+=String.fromCharCode(...bytes.slice(i,i+16384));
       pictures[id]=btoa(str);
     }
     say("Mengenkripsi…");
     const {salt,key}=credentials;
     const payload=await seal({...session,key},"bloom-backup-v1",JSON.stringify({data,pictures,today}));
     const file=new Blob([JSON.stringify({type:"bloom-backup-v1",salt,payload})],{type:"application/octet-stream"});

     if(file.size>100000000)throw Error("large");
     return file;
}
export function Transfer({session,d,today,ok}:{session:Session,d:Data,today:string,ok:boolean}){
 const [message,say]=useState(""),[busy,wait]=useState(false),[photos,include]=useState(true);
 async function send(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(busy||!ok)return;
   const f=new FormData(e.currentTarget),pass=String(f.get("pass"));
   if(pass.trim().length<10||pass!==f.get("again"))return say("Gunakan minimal 10 karakter dan ulangi sandi yang sama.");
   wait(true);say("Menyiapkan cadangan…");
   try{
     const salt=crypto.randomUUID(),key=await makeKey(await proof(pass,salt));
     const file=await makeArchive(session,d,today,photos,{salt,key},say);
     const url=URL.createObjectURL(file),a=document.createElement("a");
     a.href=url;a.download="Bloom-"+today+".bloom";a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
     say("Cadangan berhasil dibuat. Simpan file dan sandi cadangannya secara terpisah.");
   }catch(e:any){say(e.message==="photos"?"Foto melebihi 36 MB. Coba tanpa foto.":"Belum berhasil. Periksa internet atau ulangi tanpa foto.")}
   finally{wait(false)}
 }
 return <form className="stack" onSubmit={send}>
   <p>File .bloom mencakup jurnal mimpi, agenda, ibadah, dan surat yang sudah bisa dibaca. Surat tersegel tetap di situs asal hingga tanggal bukanya.</p>
   <label className="toggleCheck"><input type="checkbox" checked={photos} onChange={e=>include(e.target.checked)}/>Sertakan foto (total hingga 36 MB)</label>
   <label>Sandi khusus cadangan<input name="pass" type="password" autoComplete="new-password" required minLength={10} maxLength={200}/></label>
   <label>Ulangi sandi cadangan<input name="again" type="password" autoComplete="new-password" required minLength={10} maxLength={200}/></label>
   <small><LockKeyhole/> Gunakan sedikitnya 10 karakter. Sandi cadangan tidak bisa dipulihkan. Pulihkan melalui Impor file .bloom di Pengaturan.</small>
   <button className="btn" disabled={busy||!ok}><Download/>{!ok?"Tunggu sinkronisasi…":busy?"Memproses…":"Unduh file .bloom"}</button>
   {message&&<p role="status">{message}</p>}
 </form>
}
