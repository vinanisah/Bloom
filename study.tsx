"use client";
import {useState,useEffect,useRef} from "react";
import {AlarmClock,GraduationCap,Play,Pause,Timer,BookOpen,Film,CalendarPlus} from "lucide-react";
import {Editor,Segments,rows,meter,fieldTitle,noteField,picture,urlField} from "./collection";
import {fmt,move,from,dayKey,uid,matching} from "./model";
import {distance,left} from "./rhythm";
const dateField=['date','Tanggal','date',true];
const secs=(s:number)=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
const dur=(n:number)=>Math.floor(n/3600)+' j '+Math.floor(n/60)%60+' m';
const presets=[[25,5],[50,10],[30,5]];
export function Focus({d,put,apply,day,today,tell,go,short}:any){
 const [tick,time]=useState(Date.now()),active=d['timer:active'],[name,setName]=useState(''),[focus,f]=useState(25),[rest,r]=useState(5),[mode,switchMode]=useState(0);
 const log=rows(d,'session'),monday=move(day,-((from(day).getDay()+6)%7));
 const sum=(test:any)=>log.reduce((n,x)=>test(x.date)?n+x.seconds:n,0);
 const sec=active?active.end?Math.max(0,Math.ceil((active.end-tick)/1000)):active.remaining:focus*60;
 useEffect(()=>{if(!active?.end)return;const t=setInterval(()=>time(Date.now()),600);return ()=>clearInterval(t)},[active?.end]);
 function start(isRest=false){
  const n=isRest?active.rest:focus;time(Date.now());
  put('timer:active',{id:uid(),rest,duration:n*60,title:isRest?'Jeda':name.trim()||'Belajar',end:Date.now()+n*60000,isRest})
 }
 function finish(){
  const seconds=Math.max(0,active.duration-sec);
  if(active.isRest||!seconds){put("timer:active",null);return}
  apply({['session:'+active.id]:{title:active.title,seconds,date:today,added:Date.now()},'timer:active':{id:uid(),isRest:true,duration:active.rest*60,end:Date.now()+active.rest*60000,title:'Istirahat'}});
  tell('Sesi tersimpan. Waktunya istirahat.')
 }
 return <section className="card stack"><div className="line wrap"><h2><Timer/> Fokus belajar</h2><small>{dur(sum((s:string)=>s===today))} hari ini</small></div>
 {!active&&<><Segments options={['25 / 5','50 / 10','Atur sendiri']} selected={mode} set={(i:number)=>{switchMode(i);f(presets[i][0]);r(presets[i][1])}}/>
 {mode===2&&<div className="fields"><label>Fokus (menit)<input type="number" min={1} max={300} value={focus||''} onChange={e=>f(+e.target.value)}/></label><label>Jeda (menit)<input type="number" min={1} max={120} value={rest||''} onChange={e=>r(+e.target.value)}/></label></div>}
 <input aria-label="Fokus belajar" placeholder="Mau fokus ke apa?" maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></>}
 <div className="focusB">{active?.title||'Waktu fokus'}<strong>{secs(sec)}</strong>{active&&sec===0&&(active.isRest?'Jeda selesai':'Sesi selesai · simpan untuk mulai jeda')}</div>
 {!active?<button className="btn" onClick={()=>start()} disabled={!Number.isInteger(focus)||!Number.isInteger(rest)||focus<1||focus>300||rest<1||rest>120}><Play/>Mulai</button>:
 <div className="row wrap">{sec>0&&<button className="btn light" onClick={()=>{time(Date.now());put('timer:active',active.end?{...active,end:null,remaining:sec}:{...active,end:Date.now()+sec*1000})}}>{active.end?<><Pause/>Jeda</>:<><Play/>Lanjut</>}</button>}
 <button className="btn" disabled={!active.isRest&&sec>=active.duration} onClick={finish}>{active.isRest?'Akhiri istirahat':'Simpan sesi'}</button>
 {!active.isRest&&<button className="link" onClick={()=>{if(confirm("Batalkan sesi tanpa menyimpan?"))put("timer:active",null)}}>Batalkan</button>}</div>}
 {short?<button className="link" onClick={()=>go(25)}>Study Hub</button>:<>
 <small>Minggu pilihan · {dur(sum((s:string)=>s>=monday&&s<move(monday,7)))} · Bulan pilihan · {dur(sum((s:string)=>s.startsWith(day.slice(0,7))))}</small>
 <div className="bScroll">{log.map(x=><div key={x.key} className="line item"><span>{x.title}<small> · {fmt(x.date)}</small></span><button className="link" title="Hapus sesi" onClick={()=>{if(confirm('Hapus sesi ini?'))put(x.key,null)}}>{secs(x.seconds)} ×</button></div>)}</div></>}
 </section>
}
export function Study(p:any){
 const {d,put,today,day,go,apply}=p,[mode,set]=useState(5);
 const subjects=rows(d,'learn'),log=rows(d,"session"),dates=new Set(log.map(x=>x.date));let streak=0;
 let dt=dates.has(today)?today:move(today,-1);while(dates.has(dt)){streak++;dt=move(dt,-1)}
 const scores=rows(d,"exam").sort((a,b)=>a.date.localeCompare(b.date));
 const mistakes=rows(d,"mistake");
 const review=(x:any)=>move(x.date,[1,3,7,14][x.review||0]||14);
 const inMonth=(x:any)=>x.date.startsWith(day.slice(0,7));
 return <>
 <Segments selected={(mode+1)%6} set={(i:number)=>set((i+5)%6)} options={['Catatan belajar','Fokus & target','Materi','Perpustakaan','Latihan & evaluasi','Refleksi']}/>
 {mode===5&&<Editor {...p} title="Catatan belajar" group="studynote" search addText="Catatan baru" init={{date:today}} fields={[fieldTitle,['note','Isi catatan','area',true],picture]} custom={(x:any)=><small>{x.date&&fmt(x.date)}</small>} action={(x:any,u:any,open:any)=><button className="link" onClick={open}>Buka catatan</button>} empty="Mulai dengan satu konsep tesis yang ingin kamu ingat."><p className="hint">Ruang catatan tesis: cukup judul, isi, dan foto opsional. Cari kata kunci pada judul atau isi catatan; ketuk judul untuk membaca lengkap.</p></Editor>}
 {mode===0&&<><div className="grid"><Focus {...p}/><Editor {...p} group="count" title="Hitung mundur" fields={[fieldTitle,['date','Tenggat','date',true],noteField,picture]} sort={(a:any,b:any)=>a.date.localeCompare(b.date)} custom={(x:any)=><div><b>{left(distance(x.date,today))}</b> · {fmt(x.date)}</div>} action={(x:any)=><button className="link" onClick={()=>go(1,x.date)}>Lihat tanggal</button>} empty="Tambahkan sempro, sidang, wisuda, atau target pribadi."/></div>
 <section className="card stack"><div className="line wrap"><h2>26 minggu belajar</h2><b>{streak} hari beruntun</b></div>
 <div className="heatB">{Array.from({length:182},(_,i)=>{const s=move(today,i-181),n=log.filter(x=>x.date===s).reduce((v,x)=>v+x.seconds,0);return <button key={s} title={fmt(s)+' · '+dur(n)} aria-label={fmt(s)+' · '+dur(n)} onClick={()=>go(1,s)} style={{background:n?'var(--deep)':'var(--line)',opacity:n?Math.min(1,.4+n/5600):1}}/>})}</div>
 <small>Semakin pekat, semakin lama fokus. Istirahat juga bagian dari belajar.</small></section></>}
 {mode===1&&<Editor {...p} title="Materi" group="learn" search init={{level:0}} fields={[['title','Topik','text',true],['subject','Bidang','text',true],['done','Sudah dipelajari','check'],['level','Pemahaman (%)','number',true,0,100],urlField,noteField]}
 custom={(x:any)=><><small>{x.subject} · Pemahaman {x.level}%</small>{meter(x.level,100)}</>} action={(x:any,update:any)=><button className="link" onClick={()=>update({done:!x.done})}>{x.done?'Ulangi materi':'Tandai selesai'}</button>}>
 <p>{subjects.filter(x=>x.done).length} / {subjects.length} topik selesai. Pemahaman bisa dinilai terpisah.</p>
 {[...new Set(subjects.map(x=>x.subject))].map(s=>{const items=subjects.filter(x=>x.subject===s);return <small key={s}>{s} · {items.filter(x=>x.done).length}/{items.length} selesai · pemahaman rata-rata {Math.round(items.reduce((n,x)=>n+x.level,0)/items.length)}%</small>})}</Editor>}
 {mode===2&&<Editor {...p} title="Pustaka riset" group="read" search fields={[fieldTitle,['author','Penulis'],['year','Tahun','number',false,1,2200],['category','Kategori'],['doi','DOI'],urlField,['state','Status',['Belum dibaca','Sedang dibaca','Selesai']],['quote','Kutipan & halaman','area'],noteField,picture]} custom={(x:any)=><><small>{[x.author,x.year,x.category,x.state].filter(Boolean).join(' · ')}</small>
 {x.doi&&<p><a href={'https://doi.org/'+x.doi.replace(/^https?:\/\/doi.org\//,'')} target="_blank" rel="noreferrer">{x.doi}</a></p>}{x.quote&&<blockquote>{x.quote}</blockquote>}</>} action={(x:any,update:any)=><button className="link" onClick={()=>update({state:x.state==='Belum dibaca'?'Sedang dibaca':x.state==='Selesai'?'Belum dibaca':'Selesai'})}>Ubah status</button>}/>}
 {mode===3&&<div className="grid"><Editor {...p} title="Latihan & tryout" group="exam" init={{date:today}} fields={[fieldTitle,['subject','Subtes atau bidang','text',true],['score','Nilai','number',true,0,10000,.01],['max','Skor maksimal','number',true,1,10000,.01],['date','Tanggal','date',true,'1900-01-01',today],noteField]} validate={(v:any)=>{if(v.score>v.max)throw Error('Nilai melebihi skor maksimal.')}} custom={(x:any)=><small>{fmt(x.date)} · {x.subject} · {x.score}/{x.max}</small>}>
 {!!scores.length&&<><b>Skor total {scores.reduce((n,x)=>n+x.score,0).toFixed(1)} / {scores.reduce((n,x)=>n+x.max,0).toFixed(1)}</b><div className="barsB">{scores.slice(-20).map(x=><div key={x.key} title={fmt(x.date)+' · '+x.subject+' '+x.score} style={{height:Math.max(2,100*x.score/x.max)+'%'}}/>)}</div>
 <small>Nilai relatif per latihan · terlama ke terbaru</small>
 {[...new Set(scores.map(x=>x.subject))].map(s=>{const items=scores.filter(x=>x.subject===s),avg=items.reduce((n,x)=>n+x.score/x.max,0)/items.length;return <small key={s}>{s} · {Math.round(avg*100)}% {avg<.75?'· Coba ulangi soal yang keliru.':''}</small>})}</>}
 </Editor>
 <Editor {...p} group="mistake" title="Buku kesalahan" init={{date:today}} fields={[['title','Soal / konsep','text',true],['date','Tanggal belajar','date',true,'1900-01-01',today],['note','Penyebab & perbaikan','area',true]]} custom={(x:any)=><small>{x.review>=4?'Selesai':"Ulangi "+fmt(review(x))}</small>} action={(x:any,u:any)=><button className="link" disabled={x.review<4&&review(x)>today||!x.review&&review(x)>today} onClick={()=>u(x.review>=4?{review:0,date:today}:{review:(x.review||0)+1})}>{x.review>=4?'Mulai ulang':'Sudah mengulang'}</button>}>
 <small>Ulangi pada hari ke-1, 3, 7, dan 14. Ada {mistakes.filter(x=>!(x.review>=4)&&review(x)<=today).length} untuk diulang.</small></Editor></div>}
 {mode===4&&<div className="grid">{['Mingguan','Bulanan'].map((title,i)=>{const start=i?day.slice(0,7):move(day,-((from(day).getDay()+6)%7)),k="study:"+start;
 const secs=log.filter(x=>i?inMonth(x):x.date>=start&&x.date<move(start,7)).reduce((sum,x)=>sum+x.seconds,0);
 return <section key={k} className="card stack"><h2>Refleksi {title}</h2><small>{start} · {dur(secs)} belajar</small>
 <textarea value={d[k]||''} rows={8} maxLength={12000} placeholder="Hal yang kupahami, yang perlu diulang, dan rencana berikutnya…" onChange={e=>put(k,e.target.value)}/><button className="btn light" onClick={async()=>{try{await navigator.clipboard.writeText(start+' · '+dur(secs)+'\n'+(d[k]||''));p.tell("Disalin")}catch{p.tell("Pilih teks dan salin secara manual.")}}}>Salin refleksi</button></section>})}</div>}
 </>
}
export function Shows(p:any){
 const {d,today,put,go,tell}=p,[filter,set]=useState(0),states=['Ingin mulai','Sedang dinikmati','Selesai','Ditunda'];
 return <Editor {...p} gallery search group="show" title="Buku & tontonan" fields={[fieldTitle,['type','Jenis',['Anime','Donghua','Drama','Film','Buku','Komik','Lainnya']],['state','Status',states],['ep','Episode / halaman terakhir'],['rating','Rating (1–10)','number',false,1,10,.5],['character','Karakter favorit'],['date','Tanggal selesai','date',false,'1900-01-01',today],['note','Ulasan','area'],['photo','Poster atau sampul','file'],urlField]}
 filter={(x:any)=>!filter||states[filter-1]===x.state}
 custom={(x:any)=><small>{[x.type,x.state,x.ep&&'Posisi '+x.ep,x.rating&&'★ '+x.rating+'/10',x.character,x.date&&fmt(x.date)].filter(Boolean).join(' · ')}</small>}
 action={(x:any,u:any)=>{const id='show-'+x.key.slice(5),found=matching(d,"moment:").find(k=>k.endsWith(':'+id));
 return <>{x.state!=='Selesai'&&<button className="link" onClick={()=>u({state:'Selesai',date:today})}>Selesai hari ini</button>}
 {x.state==='Selesai'&&<button className="link" onClick={()=>{if(found)return go(16,d[found].date);const date=x.date||today;put("moment:"+date+":"+id,{title:(x.type==='Buku'||x.type==='Komik'?'Selesai membaca ':'Selesai menonton ')+x.title,date,note:x.note,added:Date.now()});tell('Momen tersimpan')}}>{found?'Lihat momen':'Jadikan momen'}</button>}</>}}>
 <Segments options={['Semua',...states]} selected={filter} set={set}/></Editor>
}

