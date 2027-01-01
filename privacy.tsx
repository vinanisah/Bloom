import {remote,client} from "./bridge";
"use client";
import {FormEvent,ReactNode,useEffect,useState} from "react";
import {LockKeyhole,KeyRound,Eye,EyeOff,ShieldCheck,CloudMoon} from "lucide-react";
import {Session,proof,access,makeKey,call} from "./session";
import {Bow} from "./art";
type Mode="login"|"create"|"change"|"recover"|"dream";
type Info={owner:string,salt:string};
async function info():Promise<Info>{
 const r=await remote("/api/access",{cache:"no-store"});if(!r.ok)throw Error();
 const value=await r.json() as Info;
 try{localStorage.removeItem("bloom-v1:"+value.owner)}catch{}
 return value;
}
export function SafeImage({session,id,alt}:{session:Session,id:string,alt:string}){
 const [src,set]=useState("");
 useEffect(()=>{
   let stopped=false,url="";set("");if(!id)return;
   call(session,"/api/photo?id="+encodeURIComponent(id)).then(async res=>{
     if(!res.ok)throw Error();
     const blob=await res.blob();
     if(!stopped){url=URL.createObjectURL(blob);set(url)}
   }).catch(()=>{if(!stopped)set("error")});
   return ()=>{stopped=true;if(url)URL.revokeObjectURL(url)}
 },[session,id]);
 return !id?<img src="./public/diary.webp" alt="Foto tidak disertakan di cadangan"/>:src==="error"?<small>Foto belum bisa dimuat.</small>:src?<img alt={alt} src={src}/>:<span>Memuat foto…</span>
}
export function Password({onOpen,main}:{onOpen:(s:Session)=>void,main?:Session}){
 const [meta,setMeta]=useState<Info>(),[error,fail]=useState(""),[busy,wait]=useState(false),[mode,choose]=useState<Mode>(main?"dream":"login");
 const [recovery,showCode]=useState(""),[visible,reveal]=useState(false);
 function init(){fail("");info().then(x=>{setMeta(x);choose(main?"dream":x.salt?"login":"create")}).catch(()=>fail("Belum terhubung. Cek internet dan akunmu."))}
 useEffect(init,[]);
 function change(m:Mode){choose(m);fail("");reveal(false)}
 const renew=["create","recover","change"].includes(mode);
 const title={create:"Buat sandi Bloom",change:"Ganti sandi",recover:"Pulihkan akses",login:"Buka Bloom",dream:"Buka jurnal mimpi"}[mode];
 async function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(busy||!meta)return;
   const form=new FormData(e.currentTarget),val=(k:string)=>String(form.get(k)||"");
   if(renew&&val("next").trim().length<8)return fail("Gunakan sedikitnya 8 karakter.");
   if(renew&&val("next")!==val("again"))return fail("Dua sandi barumu belum sama.");
   wait(true);fail("");
   try{
     const salt=crypto.randomUUID(),body:any={mode};
     if(renew){body.salt=salt;body.nextProof=await proof(val("next"),salt)}
     if(mode==="recover")body.code=val("code").toUpperCase().replace(/[^A-F0-9]/g,"").match(/.{1,4}/g)?.join("-");
     else if(mode!=="create")body.proof=await proof(val("pass"),meta.salt);
     const out=await access(meta.owner,body,main);
     if(out.recovery){setMeta({...meta,salt});showCode(out.recovery);return}
     const s:Session={owner:meta.owner,token:out.token,key:await makeKey(out.secret),dream:!!main,exit:()=>{}};
     if(!document.hidden)onOpen(s);else revoke(s);
   }catch(err){fail(err instanceof Error&&!(err instanceof TypeError)?err.message:"Cek koneksi lalu coba lagi.")}
   finally{wait(false)}
 }
 if(!meta)return <div className="stack"><p>{error||"Menyiapkan kunci…"}</p>{error&&<button className="btn" onClick={init}>Coba lagi</button>}</div>;
 if(recovery)return <div className="stack"><ShieldCheck/><h2>Simpan kode pemulihan</h2>
   <p>Simpan di pengelola sandi pribadimu. Kode ini hanya muncul sekali dan bisa dipakai untuk membuat sandi baru.</p>
   <code className="recovery">{recovery}</code><small>Jangan bagikan kode ini. Kode sebelumnya sudah tidak berlaku.</small>
   <button className="btn" onClick={()=>{showCode("");change("login")}}>Sudah kusimpan</button></div>;
 const type=visible?"text":"password";
 return <form className="stack lockForm" key={mode} onSubmit={submit}>
   <h2>{title}</h2>
   {main?<p>Masukkan lagi sandi Bloom untuk membaca dan menulis mimpi.</p>:mode==="create"?<p>Sandi ini berlaku di semua browser. Saat membuka isi mimpi, masukkan lagi sandi yang sama.</p>:mode==="login"?<p>Ruang pribadimu terkunci.</p>:null}
   {mode==="recover"?<label>Kode pemulihan<input name="code" required autoComplete="off" maxLength={60}/></label>:mode!=="create"&&<label>{mode==="change"?"Sandi saat ini":"Sandi Bloom"}<input type={type} required name="pass" autoComplete={main?"off":"current-password"} maxLength={256}/></label>}
   {renew&&<><label>Sandi baru<input name="next" required type={type} minLength={8} maxLength={256} placeholder="Minimal 8 karakter" autoComplete="new-password"/></label>
     <label>Ulangi sandi baru<input name="again" required type={type} maxLength={256} autoComplete="new-password"/></label></>}
   <button type="button" className="link showKey" onClick={()=>reveal(!visible)}>{visible?<EyeOff/>:<Eye/>}{visible?"Sembunyikan":"Lihat"} sandi</button>
   {error&&<p role="alert">{error}</p>}
   <button className="btn" disabled={busy}><KeyRound/>{busy?"Sebentar…":renew?"Simpan sandi":main?"Buka jurnal":"Masuk"}</button>
   {mode==="login"&&<div className="line wrap"><button type="button" className="link" onClick={()=>change("recover")}>Lupa sandi?</button><button type="button" className="link" onClick={()=>change("change")}>Ganti sandi</button></div>}
   {["recover","change"].includes(mode)&&<button type="button" className="link" onClick={()=>change("login")}>Kembali</button>}
 </form>
}
export function revoke(s:Session){access(s.owner,{mode:"lock"},s).catch(()=>{})}
export function PrivateBloom({children}:{children:(s:Session)=>ReactNode}){
 const [active,open]=useState<Session|null>(null);
 useEffect(()=>{
   if(!active)return;
   let last=Date.now();
   const touch=()=>{if(Date.now()-last>=300000)active.exit();else last=Date.now()};
   const tick=()=>{if(Date.now()-last>=300000)active.exit()};
   const timer=setInterval(tick,2000),events=["keydown","pointerdown","scroll","input","touchstart"];
   events.forEach(k=>window.addEventListener(k,touch,true));window.addEventListener("pagehide",active.exit);document.addEventListener("visibilitychange",tick);
   const bus=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("bloom-lock"):null;
   if(bus)bus.onmessage=()=>active.exit();
   return ()=>{bus?.close();clearInterval(timer);events.forEach(k=>window.removeEventListener(k,touch,true));document.removeEventListener("visibilitychange",tick);window.removeEventListener("pagehide",active.exit)};
 },[active]);
 if(active)return children(active);
 return <div className="lockScreen"><section className="card lockCard"><div className="lockBrand"><Bow/>Bloom <LockKeyhole/></div>
   <img className="lockPet" src="./public/hug.webp" alt=""/>
   <Password onOpen={s=>{s.exit=()=>{revoke(s);open(prev=>prev===s?null:prev)};open(s)}}/>
 <button type="button" className="link" style={{marginTop:16}} onClick={async()=>{try{await client?.auth.signOut({scope:"local"})}finally{location.reload()}}}>Keluar akun</button>
 </section></div>
}
export function lockNow(s:Session){
 if(typeof BroadcastChannel!=="undefined"){const bus=new BroadcastChannel("bloom-lock");bus.postMessage("lock");bus.close()}
 s.exit();
}
export function DreamCover({unlock}:{unlock:()=>void}){
 return <div className="dreamSeal"><img src="./public/rona/journal-1.webp" alt=""/><div><b><CloudMoon/> Mimpi terkunci</b><p>Masukkan sandi lagi untuk membuka jurnal ini.</p><button className="btn light" onClick={unlock}><LockKeyhole/>Buka mimpi</button></div></div>
}
