"use client";
import {useState,useEffect,useRef,type ReactNode} from "react";
import {Plus,X,Pencil,Trash2,Star,CalendarDays,Check,ChevronUp,ChevronDown,ImagePlus,Heart,BookOpen} from 'lucide-react';
import {matching,stages,fmt,uid,move,dayKey,from,rupiah} from './model';
import {SafeImage} from './privacy';
import {call} from './session';
import {distance,left} from './rhythm';

export const rows=(d:any,prefix:string)=>matching(d,prefix+":").map(key=>({...d[key],key})).sort((a,b)=>(b.added||0)-(a.added||0));
export function Panel({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
 return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close()}}><div className="surface"><div className="line"><h2>{title}</h2><button className="icon" aria-label="Tutup" onClick={close}><X/></button></div>{children}</div></dialog>
}
export function Segments({options,selected,set}:any){
 return <div className="bTabs">{options.map((name:string,i:number)=><button type="button" key={name} aria-pressed={selected===i} onClick={()=>set(i)}>{name}</button>)}</div>
}
export function Editor(p:any){
 const {d,put,apply,session,upload,tell,today,day}=p;
 const {group,title,fields,existing,init,action,custom,children,empty,sort,filter,summary,showPic=true,search,keep,clean}=p;
 const [edit,choose]=useState<any>(null),[busy,wait]=useState(false),[err,say]=useState(""),[query,find]=useState("");
 const all=existing||rows(d,group),entries=all.filter((x:any)=>(!filter||filter(x))&&(!query||Object.values(x).join(" ").toLowerCase().includes(query.toLowerCase())));
 if(sort)entries.sort(sort);
 function show(x:any){if(!busy){choose(x);say("")}}
 function create(){show({title:"",...init})}
 async function remove(x:any){
  if(!confirm("Hapus “"+x.title+"” dari Bloom?"))return;
  if(x.photo){try{const res=await call(session,"/api/photo?id="+x.photo,{method:"DELETE"});if(!res.ok)throw Error()}catch{return tell("Foto belum terhapus. Periksa koneksi.")}}
  put(x.key,null);if(clean)clean(x)
 }
 return <section className="card stack editorB"><div className="line wrap"><h2>{title}</h2><button className="btn" onClick={create}><Plus/>{p.addText||'Tambah'}</button></div>
 {children}
 {search&&all.length>0&&<input type="search" aria-label={"Cari "+title} placeholder={"Cari di "+title+"…"} value={query} onChange={e=>find(e.target.value)}/>}
 {summary?.(entries)}
 {!entries.length?<p className="hint">{query?"Tidak ada yang cocok.":empty||"Belum ada catatan."}</p>:<div className={p.gallery?'bGallery':'bList'}>{entries.map((x:any)=><div className="bRecord" key={x.key}>
 {x.photo&&showPic&&<button className="bThumb" onClick={()=>show(x)}><SafeImage session={session} id={x.photo} alt={x.title}/></button>}
 <div className="bGrow"><div className="line"><button className={"itemname "+(x.done?'cross':'')} onClick={()=>show(x)}>{x.title}</button>
 <div className="row"><button className="icon muted" aria-label={"Edit "+x.title} onClick={()=>show(x)}><Pencil/></button>
 <button className="icon muted" aria-label={"Hapus "+x.title} onClick={()=>remove(x)}><Trash2/></button></div></div>
 {custom?.(x)}{x.note&&<p className="excerpt">{x.note}</p>}
 {x.url&&/^https?:\/\//i.test(x.url)&&<a href={x.url} target="_blank" rel="noreferrer">Buka tautan</a>}
 {action&&<div className="row wrap recact">{action(x,(a:any)=>put(x.key,{...x,...a}),()=>show(x))}</div>}</div></div>)}</div>}
 {edit&&<Panel title={(edit.key?'Edit ':'Tambah ')+title} close={()=>show(null)}>
 <form className="stack" onSubmit={async e=>{
  e.preventDefault();if(busy)return;
  const fd=new FormData(e.currentTarget);wait(true);say("");
  try{
   const v={...edit,added:edit.added||Date.now()};delete v.key;
   for(const [key,label,type='text',required] of fields){
    if(type==='file')continue;
    const value=String(fd.get(key)||"").trim();
    if(required&&!value)throw Error("Isi "+label.toLowerCase()+".");
    if(type==='url'&&value&&!/^https?:\/\//i.test(value))throw Error("Pakai tautan https atau http.");
    v[key]=type==='number'&&value!==''?Number(value):type==='check'?fd.has(key):value
   }
   if(p.validate)p.validate(v);
   const f=fd.get('photo') as File;
   if(f?.size){try{v.photo=await upload(f)}catch{throw Error('Foto gagal diunggah. Periksa koneksi dan gunakan JPG, PNG atau WebP.')}}
   if(keep)keep(v,edit.key);else put(edit.key||group+":"+uid(),v);
   choose(null);tell('Tersimpan')
  }catch(err:any){say(err.message||"Belum tersimpan.")}finally{wait(false)}
 }}>
 {edit.photo&&<div className="fullPhoto"><SafeImage session={session} id={edit.photo} alt={edit.title}/></div>}
 {fields.map(([key,label,type="text",required=false,min,max,step]:any)=>{
  const v=edit[key]??"",props={name:key,defaultValue:v,required};
  if(type==="file"&&edit.photo)return null;
  if(type==="check")return <label className="toggleCheck" key={key}><input type="checkbox" name={key} defaultChecked={!!v}/>{label}</label>;
  return <label key={key}>{label}{Array.isArray(type)?<select {...props}>{type.map(n=><option key={n}>{n}</option>)}</select>:type==="file"?<input type="file" name={key} accept="image/jpeg,image/png,image/webp" required={required}/>:type==="area"?<textarea rows={4} maxLength={16000} {...props}/>:<input {...props} type={type} min={min??(type==='date'?'1900-01-01':type==='number'?0:undefined)} max={max??(type==='date'?'2200-12-31':type==='number'?999999999999:undefined)} step={step} maxLength={type==="url"?2000:300}/>}</label>
 })}
 {err&&<p role="alert">{err}</p>}<button className="btn" disabled={busy}>{busy?"Menyimpan…":"Simpan"}</button>
 </form></Panel>}
 </section>
}
export const fieldTitle=['title','Judul','text',true],noteField=['note','Catatan','area'],picture=['photo','Foto (opsional)','file'],urlField=['url','Tautan (opsional)','url'];
export function meter(a:number,b:number){return <div className="meter"><div style={{width:Math.min(100,100*a/Math.max(1,b))+'%'}}/></div>}
export function projectInfo(d:any,id='petasa'){
 const init=id==='petasa';
 return {title:init?'Tesis PETASA':'Proyekku',label:init?'Catatan bimbingan':'Catatan proyek',groups:init?stages.map(x=>x.title):['Persiapan','Pelaksanaan','Evaluasi'],...d['project:'+id],id};
}
export function ProjectTools({d,put,apply,project,steps,today}:any){
 const [mode,show]=useState(''),[err,say]=useState('');
 const projects=['petasa',...matching(d,'project:').map(s=>s.slice(8)).filter(x=>x!=='petasa')].map(id=>projectInfo(d,id));
 const active=projects.filter(x=>!x.archived);
 const info=mode==='new'?projectInfo({},'new'):project;
 const select=(id:string)=>put('me:project',id);
 return <section className="card stack"><div className="line wrap">
 <select style={{width:'auto',maxWidth:'100%'}} aria-label="Proyek" value={project.id} onChange={e=>select(e.target.value)}>{projects.map(x=><option key={x.id} value={x.id}>{x.title}{x.archived?' · Arsip':''}</option>)}</select>
 <button className="btn" onClick={()=>{show('new');say('')}}><Plus/>Proyek baru</button></div>
 <div className="row wrap"><button className="link" onClick={()=>{show('edit');say('')}}><Pencil/>Atur nama & tahap</button>
 <button className="link" onClick={()=>{
  if(!project.archived&&!confirm("Arsipkan proyek ini? Riwayat dan jadwal yang terhubung akan tetap ada."))return;
  const other=active.find(x=>x.id!==project.id);
  apply({['project:'+project.id]:{...project,archived:!project.archived},...other&&!project.archived?{'me:project':other.id}:{}})
 }}>{project.archived?'Aktifkan kembali':'Arsipkan proyek'}</button></div>
 {project.archived&&<small>Arsip · Riwayat proyek dan kalender masih terhubung.</small>}
 {project.date&&<p>{fmt(project.date)} · {left(distance(project.date,today))}</p>}
 {mode&&<Panel title={mode==='new'?'Proyek baru':'Atur proyek'} close={()=>show('')}><form className="stack" onSubmit={e=>{
  e.preventDefault();const f=new FormData(e.currentTarget),get=(k:string)=>String(f.get(k)||"").trim(),groups=get('groups').split(/\n/).map(s=>s.trim()).filter(Boolean);
  const id=mode==='new'?uid():project.id;
  if(!get('title')||!get("label")||!groups.length||groups.length>40)return say('Isi nama, label dan 1–40 tahap.');
  if(mode==='edit'&&steps.some((x:any)=>x.group>=groups.length))return say("Pindahkan langkah di tahap terakhir sebelum mengurangi tahap.");
  apply({["project:"+id]:{...info,id,title:get("title"),label:get("label"),groups,date:get("date")},"me:project":id});show('')
 }}>
 <label>Nama menu dan proyek<input required name="title" maxLength={40} defaultValue={mode==='new'?'':info.title}/></label>
 <label>Label catatan<input required name="label" maxLength={65} defaultValue={info.label}/></label>
 <label>Target selesai<input type="date" name="date" defaultValue={info.date||''} max="2200-12-31"/></label>
 <label>Tahap, satu per baris<textarea required name="groups" rows={6} defaultValue={info.groups.join('\n')} maxLength={1600}/></label>
 <small>Langkah mengikuti nomor baris. Untuk menambah tahap, tulis di baris terakhir.</small>
 {err&&<p role="alert">{err}</p>}<button className="btn">Simpan</button></form></Panel>}
 </section>
}
export const widgets=['Agenda','Ibadah harian','Momen','Suasana hati & jurnal','Jurnal mimpi','Kebiasaan','Siklus','Puasa','Proyek','Jurnal harian','Waktu salat','Libur & hitung mundur','Fokus belajar','Cuaca','Fase Bulan','Belanja','Kenangan hari ini'];
const defaults=[10,0,1,11,2,3,4,5,6,7,8,9,12,13,14,15,16];
export const widgetOrder=(d:any):number[]=>[...new Set<number>([...(d['home:order']||defaults),...defaults])].filter(x=>widgets[x]);
export function Dashboard({d,put,apply}:any){
 const order=widgetOrder(d),hidden=d["home:hidden"]||[12,13,14,15,16];
 function swap(i:number,j:number){const a=order.slice();[a[i],a[j]]=[a[j],a[i]];put("home:order",a)}
 return <div className="stack"><small>Centang yang ingin kamu lihat. Kartu yang disembunyikan tetap tersedia di menunya.</small>
 {order.map((id,i)=><div className="line orderB" key={id}><label className="toggleCheck"><input type="checkbox" checked={!hidden.includes(id)} onChange={()=>put('home:hidden',hidden.includes(id)?hidden.filter((x:number)=>x!==id):[...hidden,id])}/>{widgets[id]}</label>
 <div className="row"><button aria-label={'Naikkan '+widgets[id]} className="icon" disabled={!i} onClick={()=>swap(i,i-1)}><ChevronUp/></button><button aria-label={'Turunkan '+widgets[id]} className="icon" disabled={i===order.length-1} onClick={()=>swap(i,i+1)}><ChevronDown/></button></div></div>)}
 <button className="btn light" onClick={()=>apply({'home:hidden':null,'home:order':null})}>Kembalikan susunan awal</button></div>
}
export function Islam(p:any){
 const {d,put,today,day}=p;
 const g=d['quran:goal']||604,read=d['quran:page']||0;
 const events=[['Ramadan',d['dates:ramadan']||(today<='2027-02-08'?'2027-02-08':''),'ramadan'],['Idulfitri',d['dates:fitri']||(today<='2027-03-10'?'2027-03-10':''),'fitri']];
 return <><div className="grid"><section className="card stack"><h2><BookOpen/> Tilawah & khatam</h2>
 <label>Penanda bacaan terakhir<input value={d["quran:mark"]||""} onChange={e=>put("quran:mark",e.target.value)} placeholder="Nama surah dan ayat"/></label>
 <div className="fields">{[['page','Halaman selesai'],['goal','Jumlah halaman']].map(([key,title])=><label key={key}>{title}<input type="number" min={key==="goal"?1:0} max={9999} value={d["quran:"+key]??(key==="page"?0:604)} onChange={e=>put("quran:"+key,e.target.value===""?"":Math.min(9999,Math.max(0,+e.target.value)))}/></label>)}</div>
 {meter(read,g)}<small>{read>=g?"Target khatam tercapai":(g-read)+" halaman lagi"} · Sesuaikan dengan mushafmu.</small></section>
 <section className="card stack"><h2>Hari istimewa</h2>{events.map(([name,date,key])=><label key={key}>{name} {date&&"· "+left(distance(date,today))}<input type="date" value={date} onChange={e=>put("dates:"+key,e.target.value)}/></label>)}<small>Tanggal awal 2027 mengacu pada kalender NU dan SKB. Sesuaikan setelah penetapan resmi.</small></section></div>
 <Editor {...p} group="dua" title="Doa pribadi" fields={[fieldTitle,['note','Isi doa','area',true]]} search/>
 </>
}

