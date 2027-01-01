"use client";
import {useState,useEffect} from 'react';
import {MountainSnow,ChevronLeft,ChevronRight,CalendarRange,Star,Plus,Check,Pencil,ChevronDown,Undo2,ArrowDownRight,CornerUpLeft} from 'lucide-react';
import {move,fmt,uid} from './model';
import {Panel,Segments} from './collection';
import {SafeImage} from './privacy';
import {normal,adjacent,range,caption,scales,pathPage,highlight,belongs,validView,createEntry,datesLabel,first,type View,type Period} from './trail-data';
import {TrailScene} from './trail-scene';
const settings='trail:view';
const noLater=(d:string,today:string)=>d>today?today:d<first?first:d;
export const describe=(x:any)=>x.weekOf?datesLabel(x.weekOf,move(x.weekOf,6)):x.date.length===4?x.date:x.date.length===7?fmt(x.date+'-01',{month:'long',year:'numeric'}):fmt(x.date);

function AdjustRange({view,today,all,close,pick}:any){
 const [u,level]=useState(view.unit),[warn,fail]=useState('');
 const [a,from]=useState<string>(view.start),[b,to]=useState<string>(view.unit===2?move(view.end,6):view.end);
 const date=(s:string)=>u===0?s.slice(0,4):u===1?s.slice(0,7):s;
 const full=(s:string)=>s.length===(u===0?4:u===1?7:10)?(s+(u===0?'-01-01':u===1?'-01':'')):s;
 const field=(label:string,k:string,s:string,set:(v:string)=>void)=><label>{label}<input name={k} type={u===0?'number':u===1?'month':'date'} value={date(s)} required min={date(first)} max={date(k==='from'?today:today.slice(0,4)+'-12-31')} onChange={e=>{set(full(e.target.value));fail('')}}/></label>;
 return <Panel title="Atur rentang" close={close}>
 <form className="stack ltRange" onSubmit={e=>{
  e.preventDefault();
  if(!a||!b||date(a)>date(b)||date(a)>date(today))return fail('Periksa urutan tanggal. Awal rentang paling lambat hari ini.');
  const v=range(u,full(date(a)),full(date(b)));
  if(!validView(v,today))return fail('Periksa rentang yang dipilih.');
  pick(v)
 }}>
 <Segments options={scales} selected={u} set={(i:number)=>{level(i);fail('');from(noLater(a.length===10?a:today,today));to(noLater(b.length===10?b:today,today))}}/>
 <div className="ltInputs">{field('Mulai','from',a,from)}{field('Sampai','until',b,to)}</div>
 <small>{u===2?'Setiap titik merangkum Senin sampai Minggu. Tanggal pilihan akan diperluas ke minggu penuh.':'Satu momen per '+['tahun','bulan','minggu','hari'][u]+'. Rentang panjang dibagi menjadi beberapa peta.'}</small>
 <div className="row wrap ltQuick">
 <button className="btn light" type="button" onClick={()=>pick(null,u)}>Periode ini</button>
 {all.length>0&&<button className="btn light" type="button" onClick={()=>pick(range(0,all[all.length-1].date.slice(0,4)+'-01-01',today))}>Sejak kenangan pertama</button>}
 <button className="btn light" type="button" onClick={()=>pick(range(3,move(today,-29),today))}>30 hari terakhir</button></div>
 {warn&&<p role="alert">{warn}</p>}<button className="btn" type="submit">Tampilkan peta</button>
 </form></Panel>
}

function PointEditor({point:p,u,items,d,put,apply,today,session,tell,close,zoom}:any){
 const chosen=highlight(items,d[p.id]),manual=chosen&&d[p.id]?.key===chosen.key;
 const [stage,switchTo]=useState(items.length?'read':'new'),[err,say]=useState('');
 const [filter,query]=useState('');
 function done(msg:string){close();tell(msg)}
 function choose(key:string){put(p.id,{key});done('Momen pilihan tersimpan')}
 function show(mode:string){say('');switchTo(mode)}
 const editing=stage==='edit'&&chosen,writing=stage==='new'||!!editing;
 const matches=items.filter((x:any)=>[x.title,x.note,x.place,x.people].join(' ').toLowerCase().includes(filter.toLowerCase()));
 return <Panel title={p.long} close={close}>
 {writing?<form className="stack ltWrite" key={stage} onSubmit={e=>{
  e.preventDefault();
  const data=new FormData(e.currentTarget),get=(k:string)=>String(data.get(k)||'').trim(),title=get('title'),note=get('note');
  if(!title)return say('Tulis judul singkat untuk titik ini.');
  try{
   if(editing){
    apply({[chosen.key]:{...d[chosen.key],title,note},[p.id]:{key:chosen.key}});
   }else apply(createEntry(u,p,today,get('exact'),title,note,uid(),Date.now()));
   done('Kenangan tersimpan di peta')
  }catch(e:any){say(e.message)}
 }}>
 <label>Momen paling ikonik<input name="title" required maxLength={editing?Math.max(300,chosen.title.length):140} defaultValue={editing?chosen.title:''} placeholder={['Misalnya, Wisuda S1','Misalnya, Kerja pertama','Misalnya, Naik gunung','Misalnya, Piknik bareng ibu'][u]}/></label>
 <label>Cerita singkat (opsional)<textarea name="note" rows={3} maxLength={editing?Math.max(16000,chosen.note?.length||0):16000} defaultValue={editing?chosen.note:''} placeholder="Apa yang paling kamu ingat?"/></label>
 {!editing&&u!==3&&<label>Tanggal tepatnya (opsional)<input name="exact" type="date" min={p.start} max={noLater(p.end,today)}/></label>}
 <small>{editing?'Judul dan cerita di catatan asal juga ikut berubah.':u===3?'Kenangan ini juga akan muncul di Kalender Momen.':'Boleh kosongkan tanggal. Kenangan akan disimpan untuk '+['tahun','bulan','minggu'][u]+' ini. Jika tanggalnya lengkap, kenangan juga muncul di Kalender Momen.'}</small>
 {err&&<p role="alert">{err}</p>}
 <div className="line wrap"><button type="button" className="link" onClick={()=>items.length?show('read'):close()}>Batal</button><button className="btn" type="submit"><Check/>Simpan momen</button></div>
 </form>:<div className="stack ltDetails">
 {chosen?<div className="ltStory">
  {chosen.photo&&<div className="fullPhoto"><SafeImage session={session} id={chosen.photo} alt={chosen.title}/></div>}
  <small><Star fill={manual?'currentColor':'none'}/>{manual?'Pilihanmu':'Saran Bloom'} · {describe(chosen)}</small>
  <h3>{chosen.title}</h3>{chosen.note&&<p className="storyCopy">{chosen.note}</p>}
  {(chosen.people||chosen.place)&&<small>{[chosen.place,chosen.people].filter(Boolean).join(' · ')}</small>}
  <div className="row wrap">
   {!manual&&<button className="link" onClick={()=>choose(chosen.key)}><Star/>Jadikan pilihan</button>}
   <button className="link" onClick={()=>show('edit')}><Pencil/>Edit cerita</button>
  </div>
 </div>:<small>Titik ini kamu kosongkan. Pilih satu kenangan atau tulis momen baru.</small>}
 {stage==='list'||!chosen?<div className="ltChoose">
  {items.length>5&&<input aria-label="Cari momen" type="search" value={filter} onChange={e=>query(e.target.value)} placeholder="Cari momen…"/>}
  {matches.map((x:any)=><button key={x.key} className="bEvent" onClick={()=>choose(x.key)}><span>{x.title}<small>{describe(x)}</small></span>{x.key===chosen?.key?<Check/>:<ChevronRight/>}</button>)}
  {!matches.length&&<small>Tidak ada yang cocok.</small>}
 </div>:items.length>1&&<button className="btn light" onClick={()=>show('list')}>Pilih dari {items.length} kenangan<ChevronDown/></button>}
 <button className="btn" onClick={()=>show('new')}><Plus/>Tulis momen baru</button>
 <div className="row wrap">
 {chosen&&<button className="link" onClick={()=>{put(p.id,{hidden:true});done('Titik dikosongkan. Kenangan tetap ada di daftar.')}}>Kosongkan titik</button>}
 {d[p.id]&&<button className="link" onClick={()=>{put(p.id,null);done('Saran Bloom aktif lagi')}}><Undo2/>Pakai saran</button>}</div>
 </div>}
 {u<3&&(!writing||(!items.length&&stage==='new'))&&<button className="link ltZoom" onClick={zoom}><ArrowDownRight/>{['Lihat per bulan','Lihat per minggu','Lihat per hari'][u]}</button>}
 </Panel>
}

export function JourneyMap({all,today,day,d,sky,put,apply,session,tell}:any){
 const saved=d[settings],u=[0,1,2,3].includes(saved?.unit)?saved.unit:0;
 const focus=noLater(day,today);
 const view:View=validView(saved?.view,today)&&saved.view.unit===u?saved.view:normal(u,focus);
 const key=[u,view.start,view.end].join('/');
 const [cursor,position]=useState({key,page:0}),[which,choose]=useState(''),[adjust,edit]=useState(false);
 const [history,back]=useState<{view:View,page:number}[]>([]);
 const page=cursor.key===key?cursor.page:0;
 const turn=(n:number)=>position({key,page:n});
 useEffect(()=>{choose('')},[key]);
 const {points,pages,index,total}=pathPage(view,page);
 const stops=points.map(p=>{
  const items=all.filter((x:any)=>belongs(x,u,p));
  const record=highlight(items,d[p.id]);
  const label=u===1&&view.start.slice(0,4)!==view.end.slice(0,4)?fmt(p.start,{month:'short',year:'numeric'}):p.label;
  return {...p,label,items,record,pinned:!!record&&record.key===d[p.id]?.key}
 });
 const active=stops.find(p=>p.id===which);
 const change=(v:View|null,unit=u)=>{
  put(settings,{unit:v?.unit??unit,view:v});edit(false);choose('');turn(0)
 };
 function switchView(v:View|null,unit=u){back([]);change(v,unit)}
 const prev=adjacent(view,-1,today),next=adjacent(view,1,today);
 const zoom=(p:Period)=>{
  back([...history,{view,page:index}]);change(normal(u+1,noLater(p.start,today)))
 };
 const paged=pages>1,hasBack=index>0||!!prev,hasNext=index<pages-1||!!next;
 const sub=points.length>1?(u===0?points[0].label+' – '+points.at(-1)!.label:u===1?points[0].long+' – '+points.at(-1)!.long:datesLabel(points[0].start,points.at(-1)!.end)):points[0].long;
 return <section className="card ltMain" aria-label="Peta Kehidupan">
 <div className="ltTop">
  <h2><MountainSnow/> Peta Kehidupan</h2>
  <Segments options={scales} selected={u} set={(i:number)=>{if(i!==u)switchView(saved?.view?normal(i,noLater(view.anchor,today)):null,i)}}/>
 </div>
 <div className="ltBar">
  <div className="ltSteps">
   <button className="icon" aria-label="Periode sebelumnya" disabled={!hasBack} onClick={()=>index>0?turn(index-1):prev&&switchView(prev)}><ChevronLeft/></button>
   <button className="ltTitle" onClick={()=>edit(true)}>{caption(view)}<ChevronDown/></button>
   <button className="icon" aria-label="Periode berikutnya" disabled={!hasNext} onClick={()=>index<pages-1?turn(index+1):next&&switchView(next)}><ChevronRight/></button>
  </div>
  <div className="row wrap">
  {history.length>0?<button className="link" onClick={()=>{
    const last=history[history.length-1];back(history.slice(0,-1));change(last.view);position({key:[last.view.unit,last.view.start,last.view.end].join('/'),page:last.page})
  }}><CornerUpLeft/>Kembali</button>:saved?.view&&<button className="link" onClick={()=>switchView(null)}>Periode ini</button>}
  <button className="link" onClick={()=>edit(true)}><CalendarRange/>Atur rentang</button>
  </div>
 </div>
 {paged&&<div className="ltPage"><small>{sub}</small><label>Peta {pages>120?<input key={index} type="number" min="1" max={pages} aria-label="Halaman peta" defaultValue={index+1} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.blur()}} onBlur={e=>{const n=+e.currentTarget.value;if(Number.isInteger(n)&&n>=1&&n<=pages)turn(n-1);else e.currentTarget.value=String(index+1)}}/>:<select aria-label="Halaman peta" value={index} onChange={e=>turn(+e.target.value)}>{Array.from({length:pages},(_,i)=><option key={i} value={i}>{i+1}</option>)}</select>} dari {pages}</label></div>}
 <TrailScene points={stops} today={today} phase={sky.phase} onPick={p=>choose(p.id)}/>
 <div className="ltBottom">
  <small>Ketuk titik untuk menulis atau memilih satu momen per {['tahun','bulan','minggu','hari'][u]}.</small>
  <span>{stops.filter(p=>p.record).length} dari {points.length} titik terisi</span>
 </div>
 {stops.some(p=>p.record&&!p.pinned)&&<small className="ltTip"><Check/> Saran dari favorit atau kenangan terbaru. <Star fill="currentColor"/> Pilihanmu.</small>}
 {paged&&<div className="ltPager"><button disabled={!index} className="link" onClick={()=>turn(index-1)}><ChevronLeft/>Sebelumnya</button><small>{index*12+1}–{index*12+points.length} dari {total}</small><button disabled={index===pages-1} className="link" onClick={()=>turn(index+1)}>Selanjutnya<ChevronRight/></button></div>}
 {adjust&&<AdjustRange view={view} today={today} all={all} close={()=>edit(false)} pick={(v:View|null,i?:number)=>switchView(v,i??u)}/>}
 {active&&<PointEditor key={active.id} u={u} point={active} items={active.items} session={session} tell={tell} d={d} put={put} apply={apply} today={today} close={()=>choose('')} zoom={()=>zoom(active)}/>}
 </section>
}
