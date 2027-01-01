import {createRoot} from "react-dom/client";
import {useEffect,useState,type FormEvent} from "react";
import {LockKeyhole,LogIn,BookOpen} from "lucide-react";
import {Bow} from "./art";
import {client} from "./bridge";
import Bloom from "./page";

function App(){
 const [active,set]=useState(false),[error,say]=useState(""),[busy,wait]=useState(false);
 useEffect(()=>{
   if(!client)return;
   const {data}=client.auth.onAuthStateChange((event,s)=>{if(!s)set(false)});
   return ()=>data.subscription.unsubscribe()
 },[]);
 async function login(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(busy||!client)return;
   const f=new FormData(e.currentTarget);wait(true);say("");
   try{
     const {error,data}=await client.auth.signInWithPassword({email:String(f.get("email")).trim(),password:String(f.get("password"))});
     if(error||!data.session)throw Error();
     set(true);
   }catch{say("Belum bisa masuk. Cek email, sandi akun, koneksi, dan pengaturan Supabase.")}
   finally{wait(false)}
 }
 if(active)return <Bloom/>;
 return <div className="lockScreen"><section className="card lockCard">
   <div className="lockBrand"><Bow/>Bloom <LockKeyhole/></div>
   <img className="lockPet" src="./public/hug.webp" alt=""/>
   {!client||!globalThis.crypto?.subtle?<div className="stack"><h2>Siapkan Bloom</h2><p>{!client?"Hubungkan Bloom ke proyek Supabase milikmu di config.js. Setelah terhubung, kamu bisa masuk dari HP dan laptop.":"Buka situs lewat HTTPS untuk menggunakan kunci Bloom."}</p><a className="btn" href="./MULAI-DI-SINI.html"><BookOpen/>Buka panduan</a></div>:
   <form className="stack lockForm" onSubmit={login}><h2>Masuk ke Bloom</h2><p>Gunakan akun planner yang sama di semua perangkat.</p>
   <label>Email<input name="email" type="email" required autoComplete="username"/></label>
   <label>Sandi akun<input name="password" type="password" required autoComplete="current-password"/></label>
   {error&&<p role="alert">{error}</p>}
   <button disabled={busy} className="btn"><LogIn/>{busy?"Sebentar…":"Lanjut"}</button>
   <small>Kamu akan diminta memasukkan sandi Bloom setelah masuk.</small></form>}
 </section></div>
}
createRoot(document.getElementById("root")!).render(<App/>);
