"use client";
import {useState,useEffect,useMemo,useRef} from 'react';
import {FileText,Download,Table2,FileJson,LockKeyhole,CalendarRange,CalendarDays,NotebookPen} from 'lucide-react';
import {move} from './model';
import {topics,rowsFor,monthEnd,rangeName,fileName,lastTopic} from './report-data';
import {excel,word} from './report-office';
import {pdf} from './report-pdf';
import {Password,revoke} from './privacy';
import {validDate} from './trail-data';
import type {Data} from './store';
import type {Session} from './session';

export function ChooseYear({day,today,choose}:{day:string,today:string,choose:(s:string)=>void}){
 const [yy,set]=useState(+day.slice(0,4));
 const change=(year:number)=>{
  if(year<1900||year>2200||!Number.isInteger(year))return;
  const prefix=year+day.slice(4,7);
  choose(prefix+'-'+String(Math.min(+day.slice(8),+monthEnd(prefix).slice(8))).padStart(2,'0'))
 };
 const ok=Number.isInteger(yy)&&yy>=1900&&yy<=2200;
 return <form className="stack rpYear" onSubmit={e=>{e.preventDefault();if(ok)change(yy)}}>
  <label>Tahun yang ingin dibuka<input type="number" inputMode="numeric" name="year" min="1900" max="2200" value={yy||''} onChange={e=>set(Number(e.target.value))} required/></label>
  <div className="rpYears">{Array.from({length:7},(_,i)=>Math.min(2194,Math.max(1900,+day.slice(0,4)-3))+i).map(y=><button key={y} type="button" onClick={()=>change(y)} aria-pressed={y===yy}>{y}</button>)}</div>
  <small>Bulan dan hari tetap sama jika tersedia. Pilih Hari ini agar Bloom kembali mengikuti tanggal di wilayahmu.</small>
  <div className="line wrap"><button type="button" className="link" onClick={()=>choose(today)}><CalendarDays/>Hari ini</button>
  <button className="btn" type="submit" disabled={!ok}>Buka tahun</button></div>
 </form>
}

type Props={day:string,today:string,d:Data,session:Session,unlocked:boolean,allow:(s:Session)=>void,hide:()=>void,backup:()=>void};
const outputs=['PDF','Excel','Word','JSON'],ext=['pdf','xlsx','docx','json'];
const formats=[FileText,Table2,NotebookPen,FileJson];
const all=Array.from({length:lastTopic},(_,i)=>i);
export function Report({day,today,d,session,unlocked,allow,hide,backup}:Props){
 const [start,a]=useState(day.slice(0,7)+'-01'),[until,b]=useState(monthEnd(day)),[format,pick]=useState(0);
 const [selected,check]=useState(all),[dreams,show]=useState(false),[unlocking,ask]=useState(false);
 const [busy,wait]=useState(false),[message,say]=useState('');
 const live=useRef(true);
 useEffect(()=>{live.current=true;return ()=>{live.current=false}},[]);
 useEffect(()=>{if(!unlocked)show(false)},[unlocked]);
 const valid=validDate(start)&&validDate(until)&&start<=until;
 const personal=unlocked&&dreams;
 const enabled=useRef(personal);
 enabled.current=personal;
 useEffect(()=>{
  const relock=()=>{if(document.hidden){enabled.current=false;show(false);ask(false)}};
  document.addEventListener("visibilitychange",relock);
  return ()=>document.removeEventListener("visibilitychange",relock)
 },[]);
 const records=useMemo(()=>valid?rowsFor(d,start,until,today,personal):[],[d,start,until,today,personal,valid]);
 const by=Array(topics.length).fill(0);for(const x of records)by[x.topic]++;
 const rows=records.filter(x=>x.topic===lastTopic?personal:selected.includes(x.topic));
 function span(lo:string,hi:string){a(lo);b(hi);say('')}
 function toggle(n:number){
  say('');
  if(n===lastTopic){
   if(dreams){show(false);hide();return}
   if(unlocked)show(true);else ask(true);return
  }
  check(selected.includes(n)?selected.filter(v=>v!==n):[...selected,n])
 }
 async function save(){
  if(busy||!valid||!rows.length)return;
  wait(true);say('Menyiapkan laporan…');
  try{
   await new Promise(resolve=>setTimeout(resolve,40));
   if(!live.current||personal&&(!enabled.current||document.hidden))return;
   const report={from:start,until,rows};
   const blob=format===0?pdf(report):format===1?excel(report):format===2?word(report):new Blob([JSON.stringify({type:'bloom-report',from:start,until,records:rows.map(x=>({...x,topic:topics[x.topic]}))},null,2)],{type:'application/json'});
   if(!live.current||personal&&(!enabled.current||document.hidden))return;
   const link=document.createElement('a'),url=URL.createObjectURL(blob);
   link.href=url;link.download=fileName(report,ext[format]);document.body.appendChild(link);link.click();link.remove();
   setTimeout(()=>URL.revokeObjectURL(url),60000);say('Unduhan dimulai. Periksa folder unduhanmu.')
  }catch(e:any){say(e.message==='range'?'PDF terlalu panjang. Pilih rentang lebih pendek.':'Laporan belum bisa dibuat. Coba periode yang lebih pendek atau format lain.')}
  finally{wait(false)}
 }
 if(unlocking)return <div className="stack"><small>Masukkan sandi Bloom supaya jurnal mimpi bisa ikut diekspor. Hasil unduhan dapat dibaca tanpa sandi.</small>
 <Password main={session} onOpen={s=>{if(!live.current||document.hidden){revoke(s);return}allow(s);show(true);ask(false)}}/>
 <button className="link" onClick={()=>ask(false)}>Kembali tanpa mimpi</button></div>;
 return <div className="rpBox">
 <div className="rpFormats">{formats.map((Icon,i)=><button key={i} type="button" onClick={()=>{pick(i);say('')}} aria-pressed={i===format}><Icon/>{outputs[i]}</button>)}</div>
 <section>
 <h3><CalendarRange/>Rentang tanggal</h3>
 <div className="rpPresets">
 <button type="button" onClick={()=>span(today,today)}>Hari ini</button>
 <button type="button" onClick={()=>span(move(today,-6),today)}>7 hari terakhir</button>
 <button type="button" onClick={()=>span(day.slice(0,7)+'-01',monthEnd(day))}>Bulan pilihan</button>
 <button type="button" onClick={()=>span(day.slice(0,4)+'-01-01',day.slice(0,4)+'-12-31')}>Tahun {day.slice(0,4)}</button>
 <button type="button" onClick={()=>span('1900-01-01','2200-12-31')}>Semua tanggal</button>
 </div>
 <div className="rpDates"><label>Dari<input type="date" name="from" min="1900-01-01" max="2200-12-31" value={start} onChange={e=>span(e.target.value,until)}/></label>
 <label>Sampai<input type="date" name="until" min="1900-01-01" max="2200-12-31" value={until} onChange={e=>span(start,e.target.value)}/></label></div>
 {!valid&&<small role="alert">Isi kedua tanggal. Tanggal akhir harus sama atau setelah tanggal awal.</small>}
 </section>
 <section>
 <div className="line wrap"><h3>Isi laporan</h3><button className="link" onClick={()=>{check(selected.length===all.length?[]:all);say('')}}>{selected.length===all.length?'Kosongkan pilihan umum':'Pilih semua umum'}</button></div>
 <div className="rpChecks">{topics.map((t,i)=><label key={t} className="toggleCheck">
 <input type="checkbox" aria-label={t} checked={i===lastTopic?personal:selected.includes(i)} onChange={()=>toggle(i)}/><span>{t}</span>{i===lastTopic&&!personal?<LockKeyhole/>:<b>{by[i]}</b>}</label>)}</div>
 <small>Catatan yang hanya punya minggu, bulan, atau tahun masuk jika periodenya tercakup penuh. Foto, surat, dan entri tanpa tanggal tidak disertakan.</small>
 </section>
 <div className="rpFoot">
 <div className="line wrap"><div><b>{rows.length} catatan</b><small>{valid?rangeName(start,until):'Periksa rentang'}</small></div>
 <button type="button" className="btn" onClick={save} disabled={busy||!valid||!rows.length||dreams&&!unlocked}><Download/>{busy?'Menyiapkan…':'Unduh '+outputs[format]}</button></div>
 {dreams&&!unlocked&&<small role="status">Membuka jurnal mimpi…</small>}
 {valid&&!rows.length&&<small role="status">Tidak ada catatan yang cocok. Ubah tanggal atau pilihan isi.</small>}
 {message&&<small role="status">{message}</small>}
 <small>File laporan bisa dibaca tanpa sandi.{personal?' Jurnal mimpi ikut di dalamnya.':''} Untuk memulihkan data, gunakan cadangan .bloom.</small>
 <button className="link" onClick={backup}><LockKeyhole/>Buat cadangan terenkripsi</button>
 </div>
 </div>
}
