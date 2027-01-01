"use client";
import {useState,FormEvent,useRef,useEffect} from "react";
import {Star,Pencil,Trash2,X,Plus,Check,Flag} from "lucide-react";
import {prayerDues,prayers,uid,fmt} from "./model";
import type {Data} from "./store";
type Book=ReturnType<typeof prayerDues>;
type Row=Book["list"][number];
type Props={book:Book,day:string,today:string,put:(k:string,v:any)=>void,tell:(s:string)=>void};
export function Owed({book,day,today,put,tell}:Props){
 const [item,edit]=useState<Row|"new"|null>(null),[remove,ask]=useState(false),[error,fail]=useState("");
 const [showAll,all]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 function show(v:Row|"new"|null,del=false){edit(v);ask(del);fail("")}
 useEffect(()=>{if(item)dialog.current?.showModal();else dialog.current?.close()},[item]);
 const old=item&&item!=="new"?item:null;
 function submit(e:FormEvent<HTMLFormElement>){
   e.preventDefault();
   const f=new FormData(e.currentTarget);
   const existing=old?book.list.find(x=>x.key===old.key):null;
   if(old&&!existing)return fail("Catatan sudah berubah. Tutup dan coba lagi.");
   const qty=Number(f.get("qty")),i=old?old.i:Number(f.get("prayer")),date=old?.done?old.day:String(f.get("date"));
   if(remove&&existing){
     if(existing.done)return fail("Batalkan pembayaran terkait di riwayat terlebih dahulu.");
     put(existing.key,null);tell("Utang dihapus");show(null);return
   }
   if(!Number.isInteger(qty)||qty<1||qty>99999||qty<(existing?.done||0)||!date||date>today||!prayers[i])return fail("Periksa jumlah dan tanggal. Jumlah minimal sama dengan yang sudah dibayar.");
   const id=old?.id||uid();
   put("owed:"+id,{id,i,day:date,qty,priority:f.get("urgent")==="on",note:String(f.get("note")||"").trim(),created:old?.created||Date.now()});
   show(null);tell("Utang "+prayers[i]+" tersimpan")
 }
 const visible=book.list.filter(x=>x.left||showAll);
 return <section className="card owedCard">
   <div className="line wrap"><h2><Flag/> Utang salat tercatat</h2><button className="btn" onClick={()=>show("new")}><Plus/>Catat utang salat</button></div>
   <p className="hint">Catat jumlah yang kamu ingat saja. Kamu bisa menandai prioritas sendiri, termasuk setelah suci. Kalender haid tidak menambah utang otomatis.</p>
   {book.list.length>0&&<div className="line wrap"><b>{book.total} tersisa · {book.priority} prioritas</b><button className="link" onClick={()=>all(!showAll)}>{showAll?"Hanya sisa":"Tampilkan juga yang lunas"}</button></div>}
   <div className="dueList">{visible.map(v=><div key={v.key} className="row item">
     <div className="itemname"><b>{prayers[v.i]}</b> {v.priority&&!!v.left&&<span className="urgent"><Star/> Prioritas</span>}
     <small>{fmt(v.day)}{v.note?" · "+v.note:""}</small></div>
     <div className="duePaid"><b>{v.left?"Sisa "+v.left:"Lunas"}</b><small>{v.done} / {v.qty} dibayar</small></div>
     <button className="icon" aria-label={"Edit utang "+prayers[v.i]} onClick={()=>show(v)}><Pencil/></button>
     {!v.done&&<button className="icon" aria-label={"Hapus utang "+prayers[v.i]} onClick={()=>show(v,true)}><Trash2/></button>}
   </div>)}</div>
   {!visible.length&&book.list.length>0&&<p className="hint"><Check/> Semua utang yang tercatat sudah dibayar.</p>}
   <dialog ref={dialog} onCancel={()=>show(null)} aria-label="Utang salat">
     {item&&<div className="surface"><div className="line"><h2>{remove?"Hapus utang salat?":old?"Edit utang salat":"Catat utang salat"}</h2><button className="icon" onClick={()=>show(null)} aria-label="Tutup"><X/></button></div>
     <form className="stack" key={old?.id||"new"} onSubmit={submit}>
     {remove&&old?<p>Hapus catatan {prayers[old.i]} sebanyak {old.qty} kali pada {fmt(old.day)}?</p>:<>
       <label>Salat<select name="prayer" disabled={!!old} defaultValue={old?.i??0}>{prayers.map((s,i)=><option key={i} value={i}>{s}</option>)}</select></label>
       <div className="fields"><label>Jumlah (kali)<input type="number" name="qty" min={old?.done||1} max={99999} required defaultValue={old?.qty||1}/></label>
       <label>Tanggal<input name="date" type="date" min="1900-01-01" max={today} disabled={!!old?.done} required defaultValue={old?.day||(day>today?today:day)}/></label></div>
       <label className="toggleCheck"><input type="checkbox" name="urgent" defaultChecked={old?.priority}/>Dahulukan sebagai prioritas</label>
       <label>Catatan (opsional)<textarea name="note" rows={2} maxLength={500} placeholder="Misalnya, setelah suci" defaultValue={old?.note||""}/></label>
       <small>{old?.done?old.done+" kali sudah dibayar. Masukkan jumlah awal termasuk yang sudah dibayar.":"Pembayaran yang sudah dicatat sebelumnya tidak akan mengurangi utang baru ini."}</small>
     </>}
     {error&&<p role="alert">{error}</p>}
     <div className="row end"><button type="button" className="btn light" onClick={()=>show(null)}>Batal</button><button className="btn">{remove?"Hapus":"Simpan"}</button></div>
     </form></div>}
   </dialog>
 </section>
}
