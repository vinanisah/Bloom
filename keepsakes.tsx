"use client";
import {useState,useEffect,useRef,ReactNode,FormEvent} from "react";
import {Images,Camera,Gift,CalendarDays,Award,ChevronLeft,ChevronRight,Heart,Mail,MailOpen,LockKeyhole,Plus,Trash2,Pencil,Star,X,Shuffle,ImagePlus,RotateCcw} from "lucide-react";
import {fmt,monthMove,move,uid,moods} from "./model";
import {series,lastYear,recap} from "./memories";
import type {Data} from "./store";
import {SafeImage} from "./privacy";
import {Session,call} from "./session";
type Props={d:Data,session:Session,day:string,today:string,put:(k:string,v:any)=>void,go:(n:number,s?:string)=>void,tell:(s:string)=>void,upload:(f:File)=>Promise<string>};
const short=(s:string)=>fmt(s,{month:"short",day:"numeric"}),monthName=(s:string)=>fmt(s,{month:"long",year:"numeric"});
function Panel({title,children,close}:{title:string,children:ReactNode,close:()=>void}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}><div className="surface"><div className="line"><h2>{title}</h2><button className="icon" onClick={close} aria-label="Tutup"><X/></button></div>{children}</div></dialog>
}
function previous(d:Data,day:string,today:string){
 const date=lastYear(day);
 if(!date||date>today)return {date:"",photos:[],items:[],amount:0};
 const photos=series(d,"memory",date,today),items=[...series(d,"moment",date,today),...series(d,"win",date,today)];
 const amount=photos.length+items.length+Number(!!d["journal:"+date])+Number(!!d["thanks:"+date])+Number(d["mood:"+date]!=null);
 return {date,photos,items,amount};
}
type Letter={id:string,opens:string,posted:string,title:string,body:string|null};
function useLetters(session:Session){
 const [value,set]=useState<{letters:Letter[],today:string}>(),[failure,fail]=useState(false);
 async function load(){
   try{const res=await call(session,"/api/letters");if(!res.ok)throw Error();set(await res.json());fail(false)}catch{fail(true)}
 }
 useEffect(()=>{load();const check=setInterval(load,60000);window.addEventListener("focus",load);return ()=>{clearInterval(check);window.removeEventListener("focus",load)}},[session]);
 return {value,failure,load};
}
export function Highlights({d,day,today,go,session}:Props){
 const {value}=useLetters(session);
 const ready=value?.letters.filter(v=>v.body&&!d["read:"+v.id]).length;
 const old=previous(d,day,today),photos=series(d,"memory",day,today);
 return <div className="quickMem">
   <button onClick={()=>go(18)}><Camera/>{photos.length?photos.length+" foto":"Memory Lane"}</button>
   <button onClick={()=>go(20)}><Award/>Pencapaian</button>
   <button onClick={()=>go(19)}><Mail/>{ready?ready+" surat siap dibaca":"Suratku"}</button>
   <button onClick={()=>go(old.amount?23:21)}>{old.amount?<><RotateCcw/>Setahun lalu</>:<><CalendarDays/>Rekap bulanan</>}</button>
 </div>
}
export function Letters({session,d,put,tell}:Props){
 const {value,failure,load}=useLetters(session);
 const [active,set]=useState<Letter|"new"|null>(null),[busy,wait]=useState(false),[error,fail]=useState(""),[remove,ask]=useState(false);
 const [identifier,setId]=useState("");
 const show=(v:Letter|"new"|null)=>{set(v);fail("");ask(false);if(v==="new")setId(uid());if(v&&v!=="new"&&v.body)put("read:"+v.id,true)};
 async function post(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(!active||busy)return;
   const data=Object.fromEntries(new FormData(e.currentTarget));
   if(remove&&active!=="new"&&d["archive:"+active.id]&&!value?.letters.some(l=>l.id===active.id)){
      put("archive:"+active.id,null);show(null);tell("Surat dihapus");return
   }
   const body=remove&&active!=="new"?{id:active.id,remove:true}:{...data,id:identifier};
   wait(true);
   try{
     const res=await call(session,"/api/letters",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
     if(!res.ok)throw Error();
     show(null);await load();tell(remove?"Surat dihapus":"Surat disegel sampai tanggal pilihanmu.");
   }catch{fail("Gagal menyimpan. Periksa koneksi, isi surat, dan tanggal buka.")}
   finally{wait(false)}
 }
 const originals=value?.letters||[];
 const inbox:Letter[]=[...originals,...Object.keys(d).filter(k=>k.startsWith("archive:")&&d[k]?.body&&!originals.some(l=>l.id===d[k].id)).map(k=>d[k])].sort((a,b)=>a.opens.localeCompare(b.opens));
 return <>
   <section className="paperHero"><div><small>Untuk diriku nanti</small><h2>Surat dari hari ini</h2><p>Tulis sesuatu yang ingin kamu baca lagi saat waktunya tiba.</p><button disabled={!value} className="btn" onClick={()=>show("new")}><Plus/>Tulis surat</button></div><div className="envelope"><Heart/></div></section>
   {failure&&<button className="btn light" onClick={load}>Surat belum termuat. Coba lagi</button>}
   {!value&&!failure&&<p>Memuat kotak surat…</p>}
   {value&&<><div className="line wrap"><h2>Kotak surat</h2><span className="count">{inbox.filter(l=>!l.body).length} tersegel · {inbox.filter(l=>l.body).length} bisa dibaca</span></div>
     {!inbox.length&&<section className="card softEmpty"><Mail/><b>Kotak suratmu masih kosong.</b><span>Misalnya, tulis pesan untuk dirimu seusai sidang.</span></section>}
     <div className="souvenirGrid">{inbox.map(item=><button className="card letterCard" key={item.id} onClick={()=>show(item)}>
       <span className="line">{item.body?<MailOpen/>:<LockKeyhole/>}<span className="count">{item.body?d["read:"+item.id]?"Terbuka":"Belum dibaca":"Tersegel"}</span></span><h2>{item.title}</h2><small>Ditulis {fmt(item.posted)}</small><b>{item.body?"Bisa dibaca sejak ":"Buka pada "}{fmt(item.opens)}</b></button>)}</div></>}
   {active&&value&&<Panel title={remove?"Hapus surat?":active==="new"?"Surat untuk masa depan":active.title} close={()=>{if(!busy)show(null)}}>
     <form className="stack" onSubmit={post}>
       {remove?<p>Surat ini akan dihapus dari semua perangkatmu.</p>:active==="new"?<>
         <label>Judul di amplop<input name="title" placeholder="Untuk aku setelah wisuda…" required maxLength={130} pattern=".*\S.*"/></label>
         <label>Tanggal buka (WIB)<input name="opens" type="date" required min={move(value.today,1)} max="2200-12-31" defaultValue={monthMove(value.today,1)}/></label>
         <label>Isi surat<textarea rows={8} name="body" required maxLength={20000} placeholder="Halo, aku di masa depan…"/></label>
         <small>Setelah disegel, isi surat tidak bisa dibaca atau diubah sampai pukul 00.00 WIB pada tanggal pilihanmu. Judul tetap terlihat.</small></>:<>
         <small>Ditulis {fmt(active.posted)} · Buka {fmt(active.opens)}</small>
         {active.body?<p className="readLetter">{active.body}</p>:<div className="softEmpty"><LockKeyhole/><b>Masih tersegel sampai {fmt(active.opens)}</b><small>Terbuka pukul 00.00 WIB.</small></div>}
         <button type="button" className="link" onClick={()=>ask(true)}><Trash2/>Hapus surat</button></>}
       {error&&<p role="alert">{error}</p>}
       {(remove||active==="new")&&<button className="btn" disabled={busy}>{busy?"Sebentar…":remove?"Hapus surat":"Segel surat"}</button>}
     </form>
   </Panel>}
 </>
}
function StarJar({n}:{n:number}){
 const colors=["#ed91ad","#ffcf69","#a79bdd","#8ed4c5","#ffac88"];
 return <svg className="starJar" viewBox="0 0 232 234" aria-label={n+" pencapaian dalam toples"} role="img">
   <defs><linearGradient id="bottle"><stop stopColor="#fffd"/><stop offset=".55" stopColor="#fff6"/><stop offset="1" stopColor="#f9dfee"/></linearGradient></defs>
   <ellipse cx="116" cy="216" rx="89" ry="11" fill="#99567b" opacity=".12"/>
   <path d="M59 45V61Q27 73 30 99L36 185Q38 215 70 216H162Q195 215 196 185L202 99Q205 73 173 61V45Z" fill="url(#bottle)" stroke="#c7859c" strokeWidth="3"/>
   {Array.from({length:Math.min(n,24)},(_,i)=><path key={i} d="M0-13 L4-5 13-4 7 3 8 12 0 8 -9 12 -7 3 -13-4 -4-5Z" transform={"translate("+(55+i%6*24+(Math.floor(i/6)%2)*3)+" "+(194-Math.floor(i/6)*28+Math.sin(i*4)*4)+") rotate("+i*17+")"} fill={colors[i%5]} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round"/>)}
   <path d="M47 102L51 160" stroke="white" opacity=".8" strokeLinecap="round" strokeWidth="8"/>
   <rect x="49" y="22" width="134" height="26" rx="9" fill="#d59a7c" stroke="#aa6657" strokeWidth="3"/>
   <path d="M60 55H171" stroke="#e386a1" strokeWidth="7" strokeLinecap="round"/>
   <path d="M116 57C63 9 65 87 116 57C165 7 168 90 116 57L136 89M116 57L97 88" fill="#ffa4b8" stroke="#c85477" strokeWidth="4" strokeLinejoin="round"/>
   <circle cx="116" cy="57" r="8" fill="#df6484"/>
   <rect x="80" y="104" width="72" height="47" rx="13" fill="#fffaf6" stroke="#e3aab9" strokeWidth="2"/>
   <text x="116" y="135" fontFamily="Lora" fontSize="24" fill="#aa4265" textAnchor="middle">{n}</text>
 </svg>
}
export function Collection({d,day,today,upload,session,tell,put,photos,go}:Props&{photos:boolean}){
 const specific=day>today?today:day;
 const [filter,choose]=useState(""),[active,set]=useState<any>(null),[mode,pick]=useState(""),[busy,wait]=useState(false),[error,fail]=useState("");
 const [preview,see]=useState("");
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview]);
 const group=photos?"memory":"win",all=[...series(d,group,"",today),...(photos?series(d,"moment","",today).filter(x=>x.photo):[])].sort((a,b)=>b.date.localeCompare(a.date)),shown=all.filter(x=>x.date.startsWith(filter));
 const months=[...new Set<string>(all.map(x=>x.date.slice(0,7)))];
 function show(a:any,m="read"){set(a);pick(m);fail("");see("")}
 const close=()=>{if(!busy)show(null)};
 async function save(e:FormEvent<HTMLFormElement>){
   e.preventDefault();if(busy)return;
   const form=new FormData(e.currentTarget),read=(key:string)=>String(form.get(key)||"").trim();
   wait(true);fail("");
   try{
     if(mode==="remove"){
       if(active.photo){
         const r=await call(session,"/api/photo?id="+active.photo,{method:"DELETE"});
         if(!r.ok)throw Error();
       }
       put(active.key,null);tell("Catatan dihapus");
     }else{
       const date=read("date"),title=read("title"),note=read("note");
       if(!date||date>today||!title)throw Error();
       const photoId=photos?active.photo||await upload(form.get("file") as File):undefined;
       put(active.key||group+":"+uid(),{...active,title,date,note,photo:photoId,added:active.added||Date.now()});choose("");
       tell(photos?"Foto masuk ke Memory Lane":"Satu bintang untukmu!");
     }
     show(null);
   }catch{fail("Periksa koneksi dan isianmu."+(photos?" Gunakan foto JPG, PNG, atau WebP.":""))}
   finally{wait(false)}
 }
 const add=()=>show({date:specific},"edit"),title=photos?"Tambah foto":"Tambah pencapaian";
 const random=()=>show(shown[Math.floor(Math.random()*shown.length)]);
 return <>
   <section className={"paperHero "+(photos?"photoHero":"jarHero")}><div><small>{all.length} {photos?"foto tersimpan":"pencapaian"}</small><h2>{photos?"Hari-hari dalam foto":"Satu bintang, satu pencapaian"}</h2>
     <p>{photos?"Simpan foto dan cerita di baliknya.":"Dari satu halaman yang selesai sampai hari wisuda."}</p><div className="row wrap"><button className="btn" onClick={add}><Plus/>{title}</button>
     {!!shown.length&&<button className="btn light" onClick={random}><Shuffle/>{photos?"Foto acak":"Ambil bintang"}</button>}</div></div>
     {photos?<div className="samplePrint">{all.length?<SafeImage session={session} id={all[0].photo} alt={all[0].title}/>:<img alt="" src="./public/hill.webp"/>}<Heart/></div>:<StarJar n={all.length}/>}</section>
   <div className="line wrap"><h2>{photos?"Albumku":"Yang sudah kucapai"}</h2><select className="souvenirSelect" aria-label="Bulan" value={filter} onChange={e=>choose(e.target.value)}><option value="">Semua bulan</option>{months.map(x=><option key={x} value={x}>{monthName(x+"-01")}</option>)}</select></div>
   {!shown.length&&<button className="card softEmpty" onClick={add}>{photos?<ImagePlus/>:<Award/>}<b>{photos?"Simpan foto pertamamu":"Apa yang membuatmu bangga hari ini?"}</b></button>}
   {photos&&months.filter(m=>!filter||m===filter).map(m=><div className="stack" key={m}><b>{monthName(m+"-01")}</b><div className="souvenirGrid">
     {shown.filter(a=>a.date.startsWith(m)).map(a=><button className="print" key={a.key} onClick={()=>show(a)}>
       <SafeImage session={session} id={a.photo} alt={a.title}/><span>{a.title}</span><small>{fmt(a.date)}</small></button>)}</div></div>)}
   {!photos&&<div className="souvenirGrid">{shown.map((a,i)=><button className={"winCard tint"+i%4} key={a.key} onClick={()=>show(a)}><Star/><small>{fmt(a.date)}</small><b>{a.title}</b>{a.note&&<span>{a.note}</span>}</button>)}</div>}
   {active&&<Panel title={mode==="remove"?"Hapus catatan?":mode==="read"?active.title:active.key?"Edit catatan":title} close={close}>
     <form className="stack" onSubmit={save}>
       {mode==="read"?<>
         {active.photo&&<div className="fullPhoto"><SafeImage session={session} id={active.photo} alt={active.title}/></div>}
         <b>{fmt(active.date)}</b><p className="storyCopy">{active.note}</p>
         <div className="line wrap"><button type="button" className="link" onClick={()=>go(16,active.date)}><CalendarDays/>Lihat hari itu</button>
           {active.key?.startsWith("moment:")?<button className="link" type="button" onClick={()=>go(28,active.date)}>Ubah di Life Timeline</button>:<div className="row"><button type="button" className="icon" aria-label="Hapus" onClick={()=>pick("remove")}><Trash2/></button><button type="button" className="btn light" onClick={()=>pick("edit")}><Pencil/>Edit</button></div>}</div>
       </>:mode==="remove"?<p>“{active.title}” akan dihapus dari semua perangkatmu.</p>:<>
         {photos&&!active.photo&&<><label>Pilih foto<input type="file" accept="image/jpeg,image/png,image/webp" name="file" required onChange={e=>see(e.target.files?.[0]?URL.createObjectURL(e.target.files[0]):"")}/></label>{preview&&<img className="uploadPreview" src={preview} alt="Pratinjau foto"/>}</>}
         <label>{photos?"Judul foto":"Pencapaian"}<input required name="title" maxLength={180} defaultValue={active.title||""} pattern=".*\S.*" placeholder={photos?"Senja di perjalanan pulang":"Selesai revisi Bab 1"}/></label>
         <label>Tanggal<input type="date" required min="1900-01-01" max={today} name="date" defaultValue={active.date}/></label>
         <label>Cerita (opsional)<textarea rows={4} name="note" maxLength={5000} defaultValue={active.note||""}/></label></>}
       {error&&<p role="alert">{error}</p>}
       {mode!=="read"&&<div className="row end"><button type="button" className="btn light" onClick={close}>Batal</button><button className="btn" disabled={busy}>{busy?"Sebentar…":mode==="remove"?"Hapus":"Simpan"}</button></div>}
     </form>
   </Panel>}
 </>
}
function Dates({day,shift,jump,annual=false}:{day:string,shift:number,jump:(s:string)=>void,annual?:boolean}){
 return <div className="line yearPick"><button className="icon" aria-label="Sebelumnya" onClick={()=>jump(monthMove(day,-shift))}><ChevronLeft/></button>
 <h2>{annual?day.slice(0,4):monthName(day)}</h2><button className="icon" aria-label="Berikutnya" onClick={()=>jump(monthMove(day,shift))}><ChevronRight/></button></div>
}
function PhotoStrip({photos,session}:{photos:any[],session:Session}){
 return <div className="photoStrip">{photos.slice(0,3).map(a=><div key={a.key}><SafeImage session={session} id={a.photo} alt={a.title}/><span>{a.title}</span></div>)}</div>
}
export function OnThisDay({d,day,today,go,session}:Props){
 const {date,photos,items,amount}=previous(d,day,today);
 return <><section className="paperHero backHero"><div><small>Setahun sebelum {fmt(day)}</small><h2>{date?fmt(date):"Tanggal ini tidak tersedia"}</h2>
   <p>{amount?"Begini harimu waktu itu.":"Belum ada kenangan untuk tanggal ini. Pilih tanggal lain di bagian atas."}</p>
   {!!date&&<button className="btn" onClick={()=>go(16,date)}><CalendarDays/>Buka hari itu</button>}</div><img className="recallPic" src="./public/diary.webp" alt=""/></section>
   {photos.length>0&&<div className="card stack"><h2>Foto hari itu</h2><div className="souvenirGrid">{photos.map(a=><div className="print" key={a.key}><SafeImage session={session} id={a.photo} alt={a.title}/><span>{a.title}</span><p>{a.note}</p></div>)}</div></div>}
   {!!amount&&<section className="card stack"><h2>Cerita hari itu</h2>
    {d["mood:"+date]!=null&&<b>Perasaanmu waktu itu · {moods[d["mood:"+date]]}</b>}
    {items.map(i=><div key={i.key}><b>{i.key.startsWith("win:")?<Star/>:<Camera/>} {i.title}</b><p className="storyCopy">{i.note}</p></div>)}
    {["journal","thanks"].map(k=>d[k+":"+date]&&<p className="storyCopy" key={k}>{d[k+":"+date]}</p>)}
   </section>}
   <button className="btn light" onClick={()=>go(18)}><Images/>Lihat Memory Lane</button></>
}
function storyItems(list:any[],go:Props["go"],dest:number,empty:string){
 return list.length?list.map(v=><button key={v.key} className="storyItem" onClick={()=>go(dest,v.date)}><small>{short(v.date)}</small><span>{v.title}</span></button>):<p className="hint">{empty}</p>
}
export function Monthly({day,today,d,go,session}:Props){
 const m=day.slice(0,7),r=recap(d,m,today);
 const group=[["Momen",r.moments.length],["Foto",r.photos.length],["Agenda selesai",r.tasks.length],["Pencapaian",r.wins.length]];
 return <>
   <Dates day={day} shift={1} jump={s=>go(21,s)}/>
   <section className="paperHero monthHero"><div><small>Rekap otomatis · {monthName(day)}</small>
     <h2>{r.days?r.days+" hari penuh cerita":"Lembar baru bulan ini"}</h2>
     <p>{r.mood.length?"Perasaan paling sering dicatat · "+r.mood.map(i=>moods[i]).join(", ")+" ("+r.peak+" hari)":"Isi suasana hati di beranda untuk melihat polanya."}</p>
     <button className="btn light" onClick={()=>go(22)}><Gift/>Bloom Wrapped {m.slice(0,4)}</button></div>
     {r.photos.length?<PhotoStrip photos={r.photos} session={session}/>:<img className="recallPic" src="./public/hike.webp" alt=""/>}</section>
   <div className="ronaTotals">{group.map(([s,n],i)=><button className="card monthStat" key={s} onClick={()=>go([16,18,1,20][i])}><b>{n}</b><span>{s}</span></button>)}</div>
   <div className="grid">
     <section className="card stack"><h2>Momen bulan ini</h2>{storyItems(r.moments,go,16,"Momen yang kamu tulis akan muncul di sini.")}</section>
     <section className="card stack"><h2>Pencapaian</h2>{storyItems(r.wins,go,20,"Belum ada bintang di bulan ini.")}</section>
     <section className="card stack"><h2>Perjalananku</h2><b>{r.habits} kebiasaan dicentang · {r.thanks} hari menulis syukur</b><p>Rangkaian terpanjangmu bulan ini adalah {r.most} hari aktif berturut-turut.</p>
       <button className="link" onClick={()=>go(17)}>Statistik suasana hati dan ibadah</button></section>
     <section className="card stack"><h2>Yang kubawa ke bulan depan</h2><p className="storyCopy">{d["reflect:"+m+":2"]||"Apa satu hal yang ingin kamu lanjutkan?"}</p><button className="link" onClick={()=>go(11)}><Pencil/>Tulis refleksi</button></section>
   </div>
 </>
}
export function Wrapped({day,today,d,go,session}:Props){
 const [step,show]=useState(0),y=day.slice(0,4),r=recap(d,y,today);
 const top=r.mood.map(i=>moods[i]).join(", ");
 const high=Math.max(...r.months),s=monthMove(y+"-01-01",r.months.indexOf(high));
 const thesis=r.tasks.filter(v=>v.key.startsWith("thesis:"));
 const cards=[
   {label:"Bloom Wrapped · "+y,title:d["me:name"]?"Tahun "+d["me:name"]:"Tahun dalam cerita",big:r.days+" hari",copy:"Kamu mengisi Bloom selama "+r.days+" hari di tahun "+y+".",pic:"hug"},
   {label:"Ritme harimu",title:high?fmt(s,{month:"long"})+" paling ramai":"Belum ada hari aktif",big:high+" hari",copy:"Rangkaian terpanjangmu tahun ini mencapai "+r.most+" hari berturut-turut.",pic:"hike"},
   {label:"Warna perasaan",title:"Yang paling sering kamu rasakan",big:top||"Belum tercatat",copy:r.peak?"Tercatat pada "+r.peak+" hari untuk tiap perasaan di atas.":"Tandai perasaanmu di beranda.",pic:"face"},
   {label:"Momen yang terekam",title:r.photos.length+" foto di Memory Lane",big:r.moments.length+" momen",copy:r.moments.slice(0,3).map(a=>a.title).join(" · ")||"Cerita dari kalender momen akan terkumpul di sini.",pic:"diary"},
   {label:"Langkah yang selesai",title:r.habits+" kebiasaan dicentang",big:r.tasks.length+" agenda",copy:thesis.length?thesis.length+" di antaranya langkah proyek. "+thesis.slice(0,2).map(a=>a.title).join(" · "):"Setiap agenda selesai ikut dihitung sesuai tanggal rencananya.",pic:"hike"},
   {label:"Toples pencapaian",title:"Hal yang patut dirayakan",big:r.wins.length+" bintang",copy:r.wins.slice(0,3).map(a=>a.title).join(" · ")||"Simpan pencapaian kecil maupun besar di toplesmu.",pic:"jar"},
   {label:"Terima kasih, "+y,title:"Untuk diriku",big:r.thanks+" hari bersyukur",copy:d["word:"+y]?"Kata tahun ini · "+d["word:"+y]:"Apa yang ingin kamu ingat dari tahun ini?",pic:"hug"}
 ];
 const c=cards[step];
 return <><Dates annual day={day} shift={12} jump={s=>{show(0);go(22,s)}}/>
   <section className={"wrappedStory wrapColor"+step%4}>
     <div className="storyTrack">{cards.map((card,i)=><button aria-label={card.label} title={card.label} aria-pressed={step===i} key={i} onClick={()=>show(i)}/>)}</div>
     <div className="reel" key={step} aria-live="polite">
       <b>{c.label}</b>
       {step===3&&r.photos.length?<PhotoStrip photos={r.photos} session={session}/>:c.pic==="jar"?<StarJar n={r.wins.length}/>:<img className="reelArt" alt="" src={"./public/"+c.pic+".webp"}/>}
       <h2>{c.title}</h2><strong>{c.big}</strong><p>{c.copy}</p>
     </div>
     <div className="line"><button disabled={!step} className="icon" aria-label="Cerita sebelumnya" onClick={()=>show(step-1)}><ChevronLeft/></button><b>{step+1} / {cards.length}</b>
       <button className="btn" onClick={()=>show((step+1)%cards.length)}>{step===cards.length-1?"Ulangi":"Lanjut"}</button>
     </div>
   </section>
   <p className="hint storyHint">{y===today.slice(0,4)?"Rekap sementara hingga "+fmt(today)+". ":""}Rekap hanya memakai catatan yang tersedia. Mimpi dan isi surat tetap di luar rekap.</p>
 </>
}
