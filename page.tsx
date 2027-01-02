"use client";
import {ChooseYear,Report} from "./report";
import {FolderBackup} from "./report-folder";
import {Nearest,Counts} from "./countdown";
import {Atelier,Garland,customStyle} from "./atelier";
import {AutoBackup} from "./auto";
import {Telescope,ShoppingBag,Film,Layers3,Clock3,SlidersHorizontal} from 'lucide-react';
import {Observatory,Panorama,phenomena,phaseFor} from './sky';
import {usePrayer} from './nu-ui';
import {clock,PrayerPanel,DayBar,SkyOptions,Jump,Special,OtherView,Upcoming,Weather,holidays,categories,eventTone,pad} from './rhythm';
import {Study,Shows,Focus} from './study';
import {Dashboard,widgetOrder,projectInfo,ProjectTools,Islam,rows,Editor} from './collection';
import * as thesisUI from "react/jsx-runtime";
import {ThesisTimeline,GuidancePhotos} from "./thesis-tools.js";
import {Timeline,Desk} from './life';
import {Shopping,Expenses,expenses} from './pocket';
import {useMemo,useState,useEffect,useRef,ReactNode,FormEvent} from "react";
import {Mail,CalendarRange,Gift,Milestone,GalleryVerticalEnd,Award,Sun, CalendarDays,Mountain,Target,Images,Wallet,HeartPulse,NotebookPen,MoonStar,BookHeart,Leaf,Settings2,CloudCheck,ChevronDown,ChevronRight,ChevronLeft,Plus,X,Check,Menu,Trash2,Pencil,Palette,Flame,Star,Trophy,Heart,CloudOff,Clock,LoaderCircle,ClipboardList,Flower2,Flag,BookOpen,HandHeart,Droplets,Dumbbell,GlassWater,StickyNote,ImagePlus,CalendarHeart,CheckCheck,RotateCcw,Download,Video,Minus,CalendarCheck,LockKeyhole,Sunrise,ListChecks, CloudMoon,GraduationCap,Search,PenLine,Upload,ChartColumn,BookMarked,Camera,type LucideIcon} from "lucide-react";
import {CyclePage,CycleCard,DailyLog,Dreams,FastingCard,FastingDialog,ImportRona,Statistics,RonaPic} from "./diary";
import {momentKeys,fastBalance,fastingKind,faces,Core} from "./diary-model";
import {usePlan,Data} from "./store";
import {Bow,Hearts,PrayerIcon,Mood,Trail} from "./art";
import {Restore} from "./restore";
import {Transfer} from "./transfer";
import {Owed} from "./owed";
import {prayerDues,prayers,types,moods,dayKey,from,move,monthMove,fmt,uid,rupiah,matching,trackers,taskKeys,prayerCount,progress,stats,balances,Entry,qadaCounts,qadaRecords,stages,thesisSteps,dreamEntries} from "./model";
import {PrivateBloom,Password,DreamCover,SafeImage,revoke,lockNow} from "./privacy";
import * as lockUI from "react/jsx-runtime";
import {AutoLockOption} from "./auto-lock.js";
import {Session,call} from "./session";
import {Collection,Letters,Monthly,Wrapped,OnThisDay,Highlights} from "./keepsakes";
import {toMemory,linkedMemory} from "./memories";
const sections:[string,LucideIcon][][]=[
  [["Hari ini",Sun],["Kalender",CalendarDays],["Perjalanan",Mountain],["Target",Target],["Vision board",Images]],
  [["Ibadah harian",MoonStar],["Utang & qada",BookHeart],["Kebiasaan",Leaf],["Keuangan",Wallet],["Kesehatan",HeartPulse],["Konten",Video],["Refleksi",NotebookPen],["Tesis PETASA",GraduationCap],["Jurnal mimpi",CloudMoon],["Catatan haid",Droplets],["Jurnal harian",BookMarked],["Kalender momen",Camera],["Statistik",ChartColumn],["Memory Lane",GalleryVerticalEnd],["Surat masa depan",Mail],["Toples pencapaian",Award],["Rekap bulanan",CalendarRange],["Bloom Wrapped",Gift],["Setahun lalu",Milestone]],
  [["Langit & rasi",Telescope],["Study Hub",BookOpen],["Belanja & celengan",ShoppingBag],["Buku & tontonan",Film],["Life Timeline",Layers3],["Meja pribadi",StickyNote]]
];
const tabs=sections.flat();
const menus=[[0,1,16,5,6,24],[12,25,2,3,4,29],[28,18,23,19,20,21,22],[13,14,15,17,7,8,26,27,9,10,11]];
const urls=["hari-ini","kalender","perjalanan","target","vision-board","ibadah","qada","kebiasaan","keuangan","kesehatan","konten","refleksi","tesis","jurnal-mimpi","haid","jurnal-harian","momen","statistik","memory-lane","surat","pencapaian","rekap","wrapped","setahun-lalu","langit","study","belanja","hiburan","timeline","meja"];
function describe(field:string,value:any){
  const [type,id,part]=field.split(":");
  if(value==null||value==="")return "Kosong";
  if(type==="debt")return (+id===5?"Sisa ":"Qada ")+types[+id]+" · "+value.reduce((n:number,r:Entry)=>n+(+id===5?r.qty:Math.max(0,-r.qty)),0)+
    (+id===5?" hari":" kali")+"\n"+value.slice(-4).map((r:Entry)=>fmt(r.day)+"  "+(r.qty>0?"+":"")+r.qty+"  "+r.note).join("\n");
  if(type==="cycle"&&id==="periods")return value.map((x:any)=>[Core.range(x.start,x.end),x.note].join(" · ")).join("\n")||"Kosong";
  if(type==="cycle")return value.cycle+" hari · durasi "+value.length+" hari";
  if(type==="fastplan")return value.total+" hari · "+(value.from||"Semua tanggal");
  if(type==="owed")return prayers[value.i]+" · "+value.qty+" kali · "+fmt(value.day)+" "+value.note;
  if(type==="qada")return "Qada "+prayers[value.i]+" · "+fmt(value.day);
  if(type==="salat")return prayers[+part]+" · "+fmt(id)+(value?" · Sudah":" · Belum");
  if(type==="mood")return moods[value];
  if(type==="me"&&id==="theme")return themes[value];
  if(typeof value==="boolean")return value?"Dicentang":"Tidak dicentang";
  if(typeof value!=="object")return String(value);
  return [value.title||value.name,value.date,value.time,value.amount&&rupiah(value.amount),value.state,value.note,value.done?"Selesai":""].filter(Boolean).join(" · ");
}
const themes=["Sakura", "Lavender", "Persik", "Matcha", "Ballet Blush", "Blueberry Milk", "Baby Blue", "Sage Green", "Butter Yellow", "Vanilla Latte", "Chocolate Mocha", "Cherry Burgundy", "Toska", "Coral", "Midnight Blue", "Dark Purple", "Arang", "Mawar Malam"];
const colors=["#d4407b", "#9363c5", "#e68358", "#70a46b", "#b35e7c", "#665ac4", "#3283ba", "#4f826d", "#ad7910", "#a67749", "#80574f", "#9e294c", "#258a8f", "#c55350", "#284476", "#51376d", "#30333f", "#602d4c"];
const statuses=["Ide","Draf","Terjadwal","Terbit"];
type ModalState={kind:string,key?:string,item?:any,more?:any};
type Fn=(k:string,v:any)=>void;
function Modal({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
  return <dialog ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}} aria-label={title}>
    <div className="surface"><div className="line"><h2>{title}</h2><button aria-label="Tutup" type="button" onClick={close} className="icon"><X/></button></div>{children}</div>
  </dialog>
}
function Mark({on,label,flip}:{on:boolean,label:string,flip:()=>void}){return <button type="button" aria-label={label} aria-pressed={!!on} onClick={flip} className={"mark "+(on?"checked":"")}>{on&&<Check/>}</button>}
function Title({icon:Icon,title,children}:{icon:LucideIcon,title:string,children?:ReactNode}){
  return <div className="line cardhead"><div className="row"><span className="symbol"><Icon/></span><h2>{title}</h2></div>{children}</div>
}
function Meter({pct}:{pct:number}){return <div className="meter"><div style={{width:pct+"%"}}/></div>}
const empty=(txt:string)=><div className="empty"><img src="./public/diary.webp" alt=""/><span>{txt}</span></div>;
const trash=(fn:()=>void)=> <button type="button" className="icon muted" onClick={fn} aria-label="Hapus"><Trash2/></button>;
const edit=(fn:()=>void)=> <button type="button" className="icon muted" onClick={fn} aria-label="Edit"><Pencil/></button>;
const add=(fn:()=>void,label="Tambah")=><button type="button" className="btn" onClick={fn}><Plus/>{label}</button>;
const labelInput=(title:string,name:string,value:any="",type="text",required=true,ph="")=><label>{title}<input type={type} name={name} defaultValue={value} placeholder={ph} maxLength={type==="text"?120:undefined} min={type==="number"?1:type==="date"?"1900-01-01":undefined} max={type==="number"?999999999999:type==="date"?"2200-12-31":undefined} required={required} pattern={type==="text"&&required?".*\\S.*":undefined}/></label>;
async function photo(file:File,session:Session) {
  const img=await createImageBitmap(file);
  const scale=Math.min(1,1400/Math.max(img.width,img.height));
  const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
  const ctx=canvas.getContext("2d")!;ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);img.close();
  const b=await new Promise<Blob|null>(r=>canvas.toBlob(r,"image/jpeg",.86));
  if(!b)throw Error("photo");
  const id=uid();
  const res=await call(session,"/api/photo?id="+id,{method:"POST",body:b,headers:{"X-Bloom":"1"}});
  if(!res.ok)throw Error("photo");return id;
}
export default function Bloom(){
  return <PrivateBloom>{session=><Planner session={session}/>}</PrivateBloom>
}
function Planner({session}:{session:Session}){
  const [vault,unlock]=useState<Session|null>(null);
  const base=usePlan(session),secret=usePlan(vault);
  const ready=base.ready,exposed=!!vault&&secret.ready;
  const d:Data=exposed?{...base.data,...secret.data}:base.data;
  const local=base.local&&secret.local,status=vault&&secret.status!=="Tersinkron"?secret.status:base.status;
  const {conflict,getRemote,resolve}=base.conflict?base:secret;
  const sync=()=>{base.sync();if(vault)secret.sync()};
  function put(key:string,v:any){(key.startsWith("dream")?secret:base).modify(key,v)}
  function modifyMany(patch:Data){base.modifyMany(patch);if(vault)secret.modifyMany(patch)}
  function hide(){vault?.exit()}
  useEffect(()=>{
    if(!vault)return;
    const leave=()=>{if(document.hidden)vault.exit()};
    document.addEventListener("visibilitychange",leave);
    return ()=>{document.removeEventListener("visibilitychange",leave);revoke(vault)}
  },[vault]);
  const [current,now]=useState<Date|null>(null);
  useEffect(()=>{now(new Date());const t=setInterval(()=>now(new Date()),10000);return ()=>clearInterval(t)},[]);

  const [selection,select]=useState(""),[tab,setTab]=useState(0),[side,setSide]=useState(false);
  useEffect(()=>{
    const route=()=>{const index=urls.indexOf(location.hash.slice(1));setTab(index<0?0:index);setModal(null);setSide(false);setCalendar("");window.scrollTo(0,0)};
    route();window.addEventListener("popstate",route);window.addEventListener("hashchange",route);
    return ()=>{window.removeEventListener("popstate",route);window.removeEventListener("hashchange",route)};
  },[]);
  const [modal,setModal]=useState<ModalState|null>(null),[saving,save]=useState(false),[error,fail]=useState("");
  useEffect(()=>{if(vault)hide()},[tab]);
  const previousModal=useRef("");
  useEffect(()=>{
    if(previousModal.current==="report"&&modal?.kind!=="report"&&vault)hide();
    previousModal.current=modal?.kind||"";
  },[modal?.kind]);
  const [filter,setFilter]=useState(-1),[calendar,setCalendar]=useState(""),[notice,tell]=useState("");
  useEffect(()=>{if(notice){const t=setTimeout(()=>tell(""),2700);return ()=>clearTimeout(t)}},[notice]);
  const [view,setView]=useState(2);
  const network=usePrayer(base.data,session,current,ready,selection);
  const sky=clock(network.active,current||new Date(0),network),skyOn=!!d['sky:events'];
  const skyYear=+(calendar||selection||sky.today).slice(0,4);
  const astro=useMemo(()=>skyOn?phenomena(skyYear,sky.zone):[],[skyOn,skyYear,sky.zone]);
  useEffect(()=>{if(current)document.title='Bloom '+skyYear+' • Planner Harianku'},[skyYear,!!current]);
  if(!current||!ready)return <div className="loading"><img src="./public/hug.webp" alt=""/><h1>Bloom</h1>{status.startsWith("Gagal")?<><p>Planner belum terhubung. Periksa koneksi dan akunmu.</p><button className="btn" onClick={()=>sync()}>Coba lagi</button></>:<span>Menyiapkan harimu…</span>}</div>;
  const today=sky.today,day=selection||today,month=day.slice(0,7),year=day.slice(0,4);
  const greeting=["subuh","pagi","siang","sore","petang","malam"][clock({...network.active,"sky:light":-1},current,network).phase];
  const name=d["me:name"]||"",theme=d["me:theme"]||0,word=d["word:"+year]??(year==="2027"?"Bertumbuh":"");
  const style=customStyle(d["me:color"],!!d["me:dark"]);
  const st=stats(d,today),p=progress(d,day),tasks=taskKeys(d,day),salat=prayerCount(d,day),debt=balances(d),ramadan=fastBalance(d,today);
  debt[5]=ramadan.left;
  const onRest=d["rest:"+day],habs=trackers(d,"habit",day),other=trackers(d,"extra",day);
  const done=(group:string,list:any[])=>list.filter(t=>d[group+":"+day+":"+t.id]).length;
  const cal=calendar||day;
  const entries=qadaRecords(d),dues=prayerDues(d,entries),counts=qadaCounts(entries),qadaTotal=counts.reduce((x,y)=>x+y,0);
  const project=projectInfo(d,d["me:project"]||"petasa");
  const steps=thesisSteps(d).filter((x:any)=>(x.project||'petasa')===project.id);
  const guidance=project.id==='petasa'?'guidance:'+day:'guidance:'+project.id+':'+day;
  const shared={d,day,today,put,go,tell};
  const keeps={...shared,d:base.data,session,upload:(f:File)=>photo(f,session)};
  const b={...keeps,sky,apply:modifyMany,open,project,steps};
  const choice=d["home:board"]&&d[d["home:board"]];
  function conversion(key:string){
    const item=d[key],linked=linkedMemory(d,key);
    if(!item?.date||item.date>today&&!linked)return null;
    return <button type="button" className="link convert" onClick={e=>{
      if(linked){close();go(16,d[linked].date);return}
      const form=e.currentTarget.form;
      if(form&&Array.from(form.elements).some((el:any)=>el.name&&el.defaultValue!==undefined&&el.value!==el.defaultValue)){
        fail("Simpan perubahan agenda dulu, lalu pilih Jadikan momen.");return
      }
      modifyMany(toMemory(d,key,item,today));close();tell("Momen dibuat dan agenda ditandai selesai.");
    }}><Camera/>{linked?"Lihat momen":"Jadikan momen"}</button>
  }
  function editPlan(k:string){open(k.startsWith("moment:")?"moment":k.startsWith("thesis:")?"step":"task",k,d[k])}

  function open(kind:string,key="",item?:any,more?:any){fail("");setModal({kind,key,item,more});setSide(false)}
  function close(){if(!saving)setModal(null)}
  function go(n:number,s?:string){if(s&&(!Core.valid(s)))return;setModal(null);if(location.hash!=="#"+urls[n])history.pushState(null,"","#"+urls[n]);if(s!==undefined)select(s===today?"":s);setTab(n);setCalendar("");setSide(false);setFilter(-1);window.scrollTo(0,0)}
  function flip(k:string){put(k,!d[k])}
  function del(k:string){open(k.startsWith("thesis:")?"unschedule":"delete",k,d[k])}
  function note(key:string,hint:string,rows=4){return <textarea key={key} maxLength={20000} rows={rows} placeholder={hint} aria-label={hint} value={d[key]||""} onChange={e=>put(key,e.target.value)}/>}
  function quick(k:string,ph:string){return <input aria-label={ph} value={d[k]||""} maxLength={140} placeholder={ph} onChange={e=>put(k,e.target.value)}/>}
  function monthTitle(s:string){return fmt(s,{month:"long",year:"numeric"})}
  function landscape(){return <div className={(name?"hero named":"hero")+(word.length>15||name.length>10?" longer":"")+(sky.world===8?"":" dynamic light"+sky.phase+(sky.world===2?" spaceB":""))}>
    <Garland n={d["me:decor"]} side="rpSky"/>
    {sky.world===8?<Trail pct={p.pct}/>:<Panorama phase={sky.phase} world={sky.world} stars={tasks.filter(k=>d[k].done).length} pct={p.pct} sign={d['sky:sign']||'Ori'} season={sky.season} astroBunny={d['sky:bunny']}/>}<div className="heroText">
      <div className="hello"><h1>{day===today?"Selamat "+greeting:fmt(day,{weekday:"long"})}{name?<>,<br/> {name}!</>:"!"}</h1><Hearts/></div>
      <button className={"word "+(word.length>14?"long":"")} onClick={()=>open("word")}>Kata tahun {year}-ku <b>{word||"Pilih kata"}</b><Pencil/></button>
      <div className="achieve">
        <button onClick={()=>go(2)}><Flame className="fire"/>{st.streak} hari</button>
        <button onClick={()=>go(2)}><Star className="star"/>{st.points} poin</button>
        <button onClick={()=>go(2)}><Trophy className="cup"/>Level {st.level}</button>
      </div>
    </div>
    <button className="progress" onClick={()=>open("progress")}><div className="line"><strong>Progres harian</strong><span>{p.completed} dari {p.total} selesai</span></div><Meter pct={p.pct}/></button>
  </div>}
  function agenda(){
    const k="focus:"+day;
    return <section className="card agenda">
      <Title icon={ClipboardList} title={day===today?"Agenda hari ini":"Agenda"}>{add(()=>open("task"))}</Title>
      <label className="priority"><Star className="star"/>{quick(k,"Tulis prioritas utamamu…")}<Pencil/></label>
      {tasks.length? <div className="list">{tasks.map(key=><div key={key} className="row item agendaItem">
        <Mark label={d[key].title} on={d[key].done} flip={()=>put(key,{...d[key],done:!d[key].done})}/>
        <button className={"itemname "+(d[key].done?"cross":"")} onClick={()=>editPlan(key)}>{key.startsWith("thesis:")&&<GraduationCap className="thesisFlag"/>}{d[key].title}{d[key].time&&<small><Clock/>{d[key].time}</small>}</button>
        {edit(()=>editPlan(key))}{trash(()=>del(key))}{conversion(key)}
      </div>)}</div>:<button className="vacant" onClick={()=>open("task")}><img src="./public/diary.webp" alt=""/><span><strong>Belum ada agenda</strong><small>Tambah rencana pertamamu, yuk!</small></span></button>}
    </section>
  }
  function worship(full=false){
    return <section className="card worship">
      <Title icon={MoonStar} title={full?"Salat wajib":"Ibadah harian"}><span className="count">{onRest?"Jeda":salat+" / 5 salat"}</span></Title>
      {onRest?<div className="paused"><Flower2/><p>Hari ini kamu sedang jeda salat.</p><button className="link" onClick={()=>flip("rest:"+day)}>Akhiri jeda</button></div>:<div className="prayers">
        {prayers.map((pr,i)=>{const k="salat:"+day+":"+i;return <button disabled={day>today} aria-pressed={!!d[k]} className={"prayer c"+i+(d[k]?" tick":"")} key={i} onClick={()=>flip(k)}><PrayerIcon n={i}/><span>{pr}</span><i className={"mark "+(d[k]?"checked":"")}>{d[k]&&<Check/>}</i></button>})}
      </div>}
      {day>today&&<small>Salat bisa dicentang mulai tanggal ini.</small>}
      {full?<div className="line links">{onRest?<span>Salat tidak dihitung dalam progres.</span>:<button className="link" disabled={day>today} onClick={()=>modifyMany(Object.fromEntries(prayers.map((_,i)=>["salat:"+day+":"+i,salat!==5])))}><CheckCheck/>{salat===5?"Kosongkan":"Tandai semua"}</button>}<button className="link" onClick={()=>flip("rest:"+day)}>{onRest?"Aktifkan":"Jeda salat"}</button></div>:<div className="line links">
        <button className="link" onClick={()=>go(5)}><BookOpen/>Ibadah lainnya <ChevronRight/></button>
        <button className="link" onClick={()=>go(6)}><BookHeart/>Utang & qada <ChevronRight/></button>
      </div>}
    </section>
  }
  function checks(group:string,short=false){
    const isHabit=group==="habit",list=isHabit?habs:other;
    return <section className="card">
      <Title icon={isHabit?Leaf:HandHeart} title={isHabit?"Kebiasaan baik":"Ibadah lainnya"}>{short?<button className="link" onClick={()=>go(7)}>Lihat semua <ChevronRight/></button>:add(()=>open("tracker","",null,group))}</Title>
      {!list.length&&empty("Belum ada yang dipantau.")}
      <div className="list trackers">{(short?list.slice(0,3):list).map((t,i)=>{
        const k=group+":"+day+":"+t.id,Icon=(isHabit?[GlassWater,BookOpen,Dumbbell]:[BookOpen,Sunrise,MoonStar])[+t.id]||Heart;
        if(!isHabit&&t.id==="6")return <div className="row item" key={k}><button disabled={day>today} className="itemname row" onClick={()=>open("fast")}><span className="bubble b2"><Sunrise/></span>{t.name}{fastingKind(d,day)?" · "+fastingKind(d,day):""}</button><button className="icon" onClick={()=>open("fast")} aria-label="Atur puasa" disabled={day>today}><ChevronRight/></button></div>;
        return <div className="row item" key={k}>
          <button className="itemname row" onClick={()=>flip(k)}><span className={"bubble b"+i%3}><Icon/></span><span className={d[k]?"cross":""}>{t.name}</span></button>
          {!short&&edit(()=>open("tracker",t.key,t,group))}
          {!short&&trash(()=>open("archive",t.key,t))}
          <Mark on={d[k]} label={t.name} flip={()=>flip(k)}/>
        </div>
      })}</div>
      {!short&&<p className="hint">{done(group,list)} dari {list.length} selesai. Daftar ini berulang setiap hari.</p>}
    </section>
  }
  function journal(){
    const k="mood:"+day;
    return <section className="card journal">
      <Title icon={Heart} title="Suasana hati">{d[k]!=null&&<span className="count">{moods[d[k]]}</span>}</Title>
      <div className="moods moreMoods">{moods.map((m,i)=><button className={d[k]===i?"chosen":""} key={m} aria-pressed={d[k]===i} onClick={()=>put(k,d[k]===i?null:i)}>{i<5?<Mood index={i}/>:<img src={"./public/rona/mood-"+faces[i]+".webp"} alt=""/>}{m}</button>)}</div>
      {note("journal:"+day,"Ceritakan sedikit tentang harimu…",2)}
    </section>
  }
  function recordMonth(){
    const first=month+"-01",len=from(move(monthMove(first,1),-1)).getDate();
    const days=Array.from({length:len},(_,i)=>move(first,i));
    const count=days.reduce((n,s)=>n+(d["rest:"+s]?0:prayerCount(d,s)),0);
    return <section className="card">
      <Title icon={CalendarHeart} title={monthTitle(day)}><span className="count">{count} salat</span></Title>
      <div className="diaryMonth">
        {["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(t=><small key={t}>{t}</small>)}
        {Array.from({length:(from(first).getDay()+6)%7},(_,i)=><span key={i}/>)}
        {days.map(s=>{
          const rest=d["rest:"+s],n=prayerCount(d,s);
          return <button key={s} className={(day===s?"selected ":"")+(n===5&&!rest?"complete":"")} onClick={()=>go(5,s)} aria-label={fmt(s)+(rest?" jeda":" "+n+" salat")}>
            {from(s).getDate()}{rest?<span>Jeda</span>:<div>{prayers.map((pr,i)=><i key={i} className={d["salat:"+s+":"+i]?"filled":""}/>)}</div>}
          </button>
        })}
      </div>
      <p className="hint">Titik berurutan dari Subuh sampai Isya. Pilih tanggal untuk melihat atau mengubah catatan.</p>
    </section>
  }
  function dreamCover(){
    return vault?<p className="hint">{secret.status} <button className="link" onClick={sync}>Muat ulang</button></p>:<DreamCover unlock={()=>open("unlock")}/>
  }
  function dream(){
    const key="dream:"+day;
    return <section className="card dreamCard">
      <Title icon={CloudMoon} title="Mimpi tadi malam"><a className="link" href="#jurnal-mimpi" onClick={e=>{e.preventDefault();go(13)}}>Jurnal mimpi <ChevronRight/></a></Title>
      {!exposed?dreamCover():day<=today?<>{d["dreamname:"+day]&&<b>{d["dreamname:"+day]}</b>}
        {note(key,"Tadi malam aku bermimpi…",4)}
        <button className="link" onClick={hide}><LockKeyhole/>Kunci mimpi</button>
        <div className="line dreamFoot"><small>Dicatat pada tanggal bangun tidur.</small>{!!d[key]&&<button className="link" onClick={()=>open("eraseDream",key,day)}>Hapus</button>}</div></>:<p className="hint">Kamu bisa menulis mimpi saat tanggal ini tiba.</p>}
    </section>
  }
  function moments(short=false){
    const keys=momentKeys(d,day);
    return <section className="card momentCard">
      <Title icon={Camera} title={day===today?"Momen hari ini":"Momen "+smallDate(day)}>
        {day<=today&&add(()=>open("moment"))}
      </Title>
      {keys.map(k=><div className="row item" key={k}>
        <button className="itemname" onClick={()=>editPlan(k)}>{d[k].time&&<small><Clock/>{d[k].time}</small>}{d[k].title}{d[k].note&&<small>{d[k].note}</small>}</button>
        {edit(()=>editPlan(k))}{trash(()=>del(k))}
      </div>)}
      {!keys.length&&<button className="ronaRow" disabled={day>today} onClick={()=>open("moment")}><RonaPic n={0}/><span><strong>{day>today?"Tanggal mendatang":"Apa yang terjadi hari ini?"}</strong><small>{day>today?"Catat momen saat harinya tiba.":"Tulis satu atau beberapa kejadian untuk kalender momen."}</small></span></button>}
      {short&&<button className="link" onClick={()=>go(16)}>Lihat kalender momen <ChevronRight/></button>}
    </section>
  }
  function smallDate(s:string){return fmt(s,{day:"numeric",month:"short"})}
  function calendarSwitch(){
    return <div className="calendarSwitch"><button aria-pressed={tab===1} onClick={()=>go(1,day)}><CalendarDays/>Rencana</button><button aria-pressed={tab===16} onClick={()=>go(16,day)}><Camera/>Momen</button></div>
  }
  function thesis(short=false){
    const finished=steps.filter(step=>step.done).length;
    const pct=steps.length?Math.round(finished*100/steps.length):0;
    const next=steps.filter(step=>!step.done).sort((a,b)=>(a.date||"z").localeCompare(b.date||"z"))[0];
    const head=<section className={"card thesisOverview "+(short?"":"wide")}>
      <Title icon={GraduationCap} title={project.title}>{short?<button className="link" onClick={()=>go(12)}>Lihat semua <ChevronRight/></button>:<span className="count">{pct}% selesai</span>}</Title>
      <div className="line"><b>{finished} dari {steps.length} langkah selesai</b>{short&&<span className="count">{pct}%</span>}</div>
      <Meter pct={pct}/>
      {next?<button className="nextStep" onClick={()=>open("step",next.key,next)}><span><small>{next.date?(next.date<today?"Lewat tenggat · ":"Tenggat · ")+fmt(next.date):"Langkah berikutnya"}</small><b>{next.title}</b></span><ChevronRight/></button>:<p className="hint">{steps.length?"Semua langkah selesai. Selamat atas pencapaianmu!":"Tambahkan langkah pertamamu."}</p>}
    </section>;
    if(short)return head;
    return <><ProjectTools {...b}/>{head}<div className="grid thesisGrid">
      {(project.groups as string[]).map((stage,i)=>{
        const group=steps.filter(x=>x.group===i),n=group.filter(x=>x.done).length;
        return <section key={i} className="card stage">
          <div className="line"><h2>{stage}</h2><span className="count">{n} / {group.length}</span></div>
          <Meter pct={group.length?100*n/group.length:0}/>
          {group.map(step=><div key={step.key} className="row item">
            <Mark label={"Selesai · "+step.title} on={step.done} flip={()=>put(step.key,{...step,done:!step.done})}/>
            <button className="itemname" onClick={()=>open("step",step.key,step)}><span className={step.done?"cross":""}>{step.title}</span>
              {step.date&&<small className={step.date<today&&!step.done?"late":""}><CalendarDays/>{fmt(step.date)} {step.time}</small>}{step.note&&<small>{step.note}</small>}
            </button>
            <button className="icon muted" aria-label={"Edit "+step.title} onClick={()=>open("step",step.key,step)}><Pencil/></button>
          </div>)}
          <button className="link" onClick={()=>open("step","",{group:i,project:project.id})}><Plus/>Tambah langkah</button>
        </section>
      })}
    </div>
    <ThesisTimeline {...b} ui={thesisUI} Editor={Editor} rows={rows} uid={uid} fmt={fmt}/>
    <section className="card"><Title icon={NotebookPen} title={project.label}/>{note(guidance,"Tulis catatan dan langkah berikutnya…",5)}<p className="hint">{fmt(day)} · Ubah tanggal di atas untuk melihat catatan proyek lain.</p></section>
    <GuidancePhotos {...b} ui={thesisUI} Editor={Editor} rows={rows} fmt={fmt}/>
    </>
  }
  function tickQada(i:number){
    if(day>today)return;
    const id=uid();
    const due=dues.next(i,day);
    put("qada:"+id,{id,i,day,qty:1,...due?{due:due.id}:{},note:due?(due.priority?"Bayar prioritas":"Bayar utang")+" · "+fmt(due.day):"",created:Date.now()});
    tell("Qada "+prayers[i]+" +1"+(due?" · Sisa "+(dues.sum(i)-1):" · Tercatat"));
  }
  function debts(){
    const selected=qadaCounts(entries,day);
    const paidDays=Object.keys(d).filter(k=>k.startsWith("fasting:")&&d[k]==="Qada").map(k=>k.slice(8));
    const history=entries.filter(e=>filter===-1||e.i===filter);
    return <>
      <section className="card qadaCard">
        <Title icon={MoonStar} title="Qada salat"><span className="count">{qadaTotal} sudah diqada</span></Title>
        <p className="hint">Tekan +1 setiap selesai qada. Sisa berkurang untuk salat yang sama, dimulai dari prioritas lalu utang terlama hingga tanggal pilihanmu.</p>
        <div className="line qDate"><b><CalendarDays/>{fmt(day)}</b>{day!==today&&<button className="link" onClick={()=>go(6,today)}>Hari ini</button>}</div>
        {day>today&&<p className="hint">Pilih tanggal hari ini atau sebelumnya untuk mencatat qada.</p>}
        <div className="qadaGrid">{prayers.map((s,i)=>{
          const last=entries.find(e=>e.i===i&&e.day===day&&!e.legacy);
          return <div className={"qadaTile c"+i} key={s}>
            <span className="qName"><PrayerIcon n={i}/>{s}</span>
            <div className="dueValue"><small>Sisa tercatat</small><strong>{dues.sum(i)} <small>kali</small></strong>{dues.sum(i,true)>0?<span className="urgent"><Star/>{dues.sum(i,true)} prioritas</span>:<span className="noUrgent">Tanpa prioritas</span>}</div>
            <div className="qFigure"><small>Sudah diqada</small><b>{counts[i]} <small>kali</small></b><small>{day===today?"Hari ini":fmt(day,{day:"numeric",month:"short"})} · {selected[i]}</small></div>
            <div className="qControls"><button className="icon" aria-label={"Batalkan satu qada "+s+" tanggal terpilih"} disabled={!last} onClick={()=>{if(last){put(last.key,null);tell("Satu qada "+s+" dibatalkan")}}}><Minus/></button>
              <button className="btn" aria-label={"Tambah satu qada "+s} disabled={day>today} onClick={()=>tickQada(i)}>+1</button></div>
          </div>
        })}</div>
        <p className="hint">Kalau tidak ada utang yang cocok, +1 hanya menambah total qada. Tombol − membatalkan pembayaran terakhir pada tanggal pilihanmu dan mengembalikan sisanya jika ada.</p>
      </section>
      <Owed book={dues} day={day} today={today} put={put} tell={tell}/>
      <div className="grid debtGrid">
        <section className="card">
          <Title icon={Sunrise} title="Utang puasa"/>
          <h2 className="amount">{debt[5]} <small>hari tersisa</small></h2>
          <p className="hint">{ramadan.configured?ramadan.paid+" hari sudah diqada · Total utang "+ramadan.total+" hari":"Atur utang awal untuk menghitung sisa Ramadan."}{ramadan.from?" · Sejak "+fmt(ramadan.from):""}</p>
          {ramadan.configured&&<Meter pct={ramadan.total?Math.min(100,100*ramadan.paid/ramadan.total):100}/>}
          <div className="row wrap fastButtons">{add(()=>open("debt","",5,1),"Catat utang")}<button className="btn light" onClick={()=>open("payfast")}><Check/>Bayar qada</button></div>
          <button className="link" onClick={()=>open("fastplan")}><Settings2/>Atur total dan tanggal mulai</button>
          {paidDays.length>0&&<details className="fastHistory"><summary>Jurnal qada puasa ({paidDays.length})</summary>{paidDays.sort().reverse().map(s=><button className="link" key={s} onClick={()=>{select(s);open("fast")}}>{fmt(s)}{s<ramadan.from?" · di luar periode":ramadan.manualDates.has(s)?" · sudah dihitung manual":""}<PenLine/></button>)}</details>}
        </section>
        <section className="card"><Title icon={Clock} title="Riwayat"><select aria-label="Filter riwayat" value={filter} onChange={e=>setFilter(+e.target.value)}><option value={-1}>Semua</option>{types.map((s,i)=><option key={i} value={i}>{s}</option>)}</select></Title>
          <div className="historyList">{history.length?history.map(e=>{
            const paid=e.i<5&&(!e.legacy||e.qty<0);
            return <div className="item row" key={e.id}>
              <span className="itemname">{e.s} · {paid?"Qada":e.i<5?"Arsip utang lama":e.qty<0?"Qada":"Utang"}<small>{fmt(e.day)}{e.note?" · "+e.note:""}</small></span>
              <strong className={paid||e.qty<0?"green":""}>{e.i===5?(e.qty>0?"+":"−"):""}{Math.abs(e.qty)} {e.i===5?"hari":"kali"}</strong>{trash(()=>open("undo",e.key,e))}
            </div>
          }):empty("Belum ada catatan.")}</div>
          {entries.some(e=>e.legacy&&e.i<5)&&<p className="hint">Pembayaran salat sebelumnya ikut dihitung. Arsip utang lama hanya disimpan sebagai riwayat.</p>}
        </section>
      </div>
    </>
  }
  function monthGrid(past=false){
    const first=cal.slice(0,7)+"-01",offset=(from(first).getDay()+6)%7;
    const days=from(move(monthMove(first,1),-1)).getDate();
    const all=Array.from({length:days},(_,i)=>{
      const date=move(first,i);
      const keys=past?momentKeys(d,date):taskKeys(d,date),priority=past?"":d["focus:"+date]?.trim();
      return {date,keys,priority};
    });
    function choose(s:string){if(Core.valid(s)){select(s);setCalendar(s)}}
    const related=Object.entries(base.data).flatMap(([key,x]:any)=>{
      if(!x?.date)return [];
      if(past)return key.startsWith('memory:')?[{date:x.date,title:'Foto · '+x.title,tab:18}]:[];
      if(key.startsWith('count:'))return [{date:x.date,title:(x.time?x.time+' · ':'')+x.title,tab:25}];
      if(key.startsWith('project:')&&!x.archived)return [{date:x.date,title:'Proyek · '+x.title,tab:12,id:key.slice(8)}];
      if(key.startsWith('lifegoal:')||key.startsWith('choice:'))return [{date:x.date,title:'Ingat · '+x.title,tab:29}];
      return []
    });
    const extra=(s:string)=><>{related.filter(x=>x.date===s).map((x:any,i:number)=><button className="calEvent calThesis" key={i} onClick={()=>{if(x.tab===25){open("counts");return}if(x.id)put("me:project",x.id);go(x.tab,s)}}><span>{x.title}</span></button>)}</>;
    const skyDate=(s:string)=>astro.filter(x=>x.date===s);
    function change(n:number){
      const start=monthMove(cal,n),s=today.startsWith(start.slice(0,7))?today:start;
      choose(view===2?s:view===3?(+cal.slice(0,4)+n)+'-01-01':move(cal,n*(view===0?1:7)));
    }
    function calendarEntry(k:string,s:string){
      const task=d[k],isStep=k.startsWith("thesis:");
      return <button key={k} style={task.category!=null?{borderLeft:'4px solid '+eventTone[task.category],background:'color-mix(in srgb,'+eventTone[task.category]+' 11%,var(--surface,white))',color:'var(--ink)'}:undefined} className={"calEvent "+(past?"calMoment ":"")+(isStep?"calThesis ":"")+(task.done?"finished":"")} onClick={()=>{select(s);setCalendar(s);editPlan(k)}}>
        {task.done?<Check/>:isStep?<GraduationCap/>:null}
        <span>{task.time&&<b>{task.time} </b>}{task.title}</span>
      </button>
    }
    return <section className="card calendar"><div className="line cardhead"><button className="icon" aria-label={["Hari","Minggu","Bulan","Tahun"][view]+" sebelumnya"} onClick={()=>change(-1)}><ChevronLeft/></button><h2>{view===3?year:view===0?fmt(cal):monthTitle(cal)}</h2><button className="icon" aria-label={["Hari","Minggu","Bulan","Tahun"][view]+" berikutnya"} onClick={()=>change(1)}><ChevronRight/></button></div>
      <Jump cal={cal} choose={choose} view={view} setView={setView} skyOn={skyOn} toggle={()=>flip('sky:events')}/>
      {view!==2?<OtherView {...b} cal={cal} choose={choose} view={view} setView={setView} past={past} astro={astro} entry={calendarEntry} extra={extra} related={related}/>:<div className="monthSheet">{["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(s=><b key={s}>{s}</b>)}
        {Array.from({length:Math.ceil((offset+days)/7)},(_,week)=>{
          const dates=all.slice(Math.max(week*7-offset,0),(week+1)*7-offset);
          const planned=dates.filter(x=>x.keys.length||x.priority||holidays[x.date]||skyDate(x.date).length||related.some(r=>r.date===x.date));
          return <div className="calWeek" key={week}>
            {dates.map(({date:s,keys,priority})=>
              <div key={s} style={{gridColumn:(from(s).getDay()+6)%7+1}} className={"calDay "+(holidays[s]?.startsWith("+")?"cutiDay ":holidays[s]||!from(s).getDay()?"redDay ":"")+(s===today?"today ":"")+(s===day?"picked ":"")+(keys.length||priority?"planned":"")}>
                <button className="calDate" aria-label={fmt(s)} onClick={()=>{select(s);setCalendar(s)}}>
                  <span>{from(s).getDate()}</span><span className="calDots">{(keys.length>0||priority)&&<i/>}{!past&&prayerCount(d,s)>0&&<i/>}{!past&&(d["journal:"+s]||d["dream:"+s]?.trim())&&<i/>}</span>
                </button>
                <div className="calInside"><Special date={s} astro={skyDate(s)}/>{extra(s)}
                  {priority&&<button className="calEvent calPriority" onClick={()=>go(0,s)}><Star className="star"/><span>{priority}</span></button>}
                  {keys.map(k=>calendarEntry(k,s))}
                </div>
              </div>)}
            {planned.length>0&&<div className="calWeekList">{planned.map(({date:s,priority,keys})=><div className="weekRow" key={s}>
              <button className="weekLabel" onClick={()=>go(0,s)}>{fmt(s,{weekday:"short",day:"numeric"})}</button>
              <div><Special date={s} astro={skyDate(s)}/>{extra(s)}{priority&&<button className="calEvent calPriority" onClick={()=>go(0,s)}><Star className="star"/><span>{priority}</span></button>}
                {keys.map(k=>calendarEntry(k,s))}
              </div>
            </div>)}</div>}
          </div>
        })}
      </div>}
      <div className="line calBottom"><small>{past?"Pilih tanggal untuk mencatat kejadian. Ketuk momen untuk mengedit.":"Pilih tanggal untuk melihat agenda. Ketuk judul untuk mengedit."}</small>{past?<button className="btn" disabled={day>today} onClick={()=>open("moment")}><Plus/>Momen</button>:add(()=>open("task"),"Agenda")}</div>
    </section>
  }
  function journey(){
    const yearStart=year+"-01-01",arr=Array.from({length:12},(_,i)=>monthMove(yearStart,i));
    const dates=Array.from(st.dates);
    return <><div className="grid"><section className="card"><Title icon={Trophy} title={"Level "+st.level}/><h2 className="amount">{st.points} <small>poin</small></h2><Meter pct={st.points%200/2}/><p className="hint">Setiap agenda, salat, ibadah lain, dan kebiasaan yang selesai bernilai 10 poin. Naik level setiap 200 poin.</p></section>
    <section className="card"><Title icon={Flame} title="Hari beruntun"/><h2 className="amount">{st.streak} <small>hari</small></h2><p className="hint">Centang minimal satu aktivitas setiap hari untuk melanjutkan rangkaianmu. Hari ini masih bisa kamu isi.</p></section></div>
    <section className="card"><Title title={"Perjalanan "+year} icon={Mountain}/><div className="months">{arr.map(s=>{const n=dates.filter(t=>t.startsWith(s.slice(0,7))).length;return <button key={s} onClick={()=>go(1,s)}><strong>{fmt(s,{month:"long"})}</strong><span>{n} hari aktif</span><Meter pct={100*n/from(move(monthMove(s,1),-1)).getDate()}/></button>})}</div></section></>
  }
  function records(type:string){
    const money=type==="cash",goals=type==="goal",content=type==="post",board=type==="vision";
    const keys=matching(d,type+":").filter(k=>!money||d[k].date?.startsWith(month)).sort((a,b)=>(d[b].date||"").localeCompare(d[a].date||"")||d[b].added-d[a].added);
    const total=(sign:number)=>keys.filter(k=>d[k].sign===sign).reduce((s,k)=>s+d[k].amount,0);
    const titles=money?"Transaksi":goals?"Targetku":content?"Rencana konten":"Papan impian";
    return <>
      {money&&<div className="summary">{["Pemasukan","Pengeluaran","Selisih"].map((t,i)=><div className="card" key={i}><small>{t}</small><strong>{rupiah([total(1),total(-1),total(1)-total(-1)][i])}</strong></div>)}</div>}
      <section className="card"><Title title={titles} icon={money?Wallet:goals?Flag:content?Video:Images}>{add(()=>open(type))}</Title>
      {goals&&keys.length>0&&<Meter pct={100*keys.filter(k=>d[k].done).length/keys.length}/>}
      {!keys.length?empty(money?"Belum ada transaksi bulan ini.":goals?"Apa yang ingin kamu capai?":content?"Catat ide konten pertamamu.":"Tambahkan foto atau tulis impianmu."):
      <div className={board?"board":"list"}>{keys.map(key=>{const item=d[key];
        return <div key={key} className={board?"polaroid":"row item"}>
          {board&&item.photo&&<SafeImage session={session} id={item.photo} alt={item.title}/>}
          {goals&&<Mark on={item.done} label={item.title} flip={()=>put(key,{...item,done:!item.done})}/>}
          <button className={"itemname "+(item.done?"cross":"")} onClick={()=>open(type,key,item)}>{item.title}
            {item.date&&<small>{goals?"Target ":""}{fmt(item.date)}</small>}
            {item.note&&<small>{item.note}</small>}
          </button>
          {money&&<strong className={item.sign===1?"green":""}>{(item.sign===1?"+":"−")+rupiah(item.amount)}</strong>}
          {content&&<select aria-label="Status konten" value={item.state} onChange={e=>put(key,{...item,state:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select>}
          <div className="row actions">{edit(()=>open(type,key,item))}{trash(()=>del(key))}</div>
        </div>})}</div>}
      </section>
    </>
  }
  function health(){
    const water=d["water:"+day]||0;
    return <><div className="grid"><section className="card"><Title icon={Droplets} title="Air minum"/><div className="line"><button className="icon" aria-label="Kurangi gelas" onClick={()=>put("water:"+day,Math.max(0,water-1))}><Minus/></button><h2 className="amount">{water} <small>gelas</small></h2><button className="icon" aria-label="Tambah gelas" onClick={()=>put("water:"+day,water+1)}><Plus/></button></div></section>
    <section className="card"><Title icon={MoonStar} title="Tidur & aktivitas"/><div className="fields">{["Tidur (jam)","Aktivitas (menit)"].map((s,i)=><label key={s}>{s}<input type="number" min={0} step={i?1:0.5} max={i?1440:24} value={d["health:"+day+":"+i]??""} onChange={e=>put("health:"+day+":"+i,e.target.value===""?"":Math.max(0,Math.min(+e.target.value,i?1440:24)))}/></label>)}</div></section></div>
    <CycleCard {...shared}/><section className="card"><Title icon={HeartPulse} title="Catatan tubuh"/>{note("body:"+day,"Apa yang kamu rasakan hari ini?")}</section></>
  }
  function reflection(){
    return <><div className="grid">{journal()}<section className="card"><Title icon={Flower2} title="Jurnal syukur"/>{note("thanks:"+day,"Hari ini aku bersyukur karena…",6)}</section></div>
    <section className="card"><Title icon={RotateCcw} title={"Refleksi "+monthTitle(day)}/><div className="fields">{["Hal yang membuatku bangga","Yang ingin aku perbaiki","Niat untuk bulan depan"].map((s,i)=><label key={s}>{s}{note("reflect:"+month+":"+i,"Tulis di sini…")}</label>)}</div></section></>
  }
  function settings(){
    return <><div className="line wrap"><h2>Warna Bloom</h2><button className="link" onClick={()=>open("sky")}><Telescope/>Atur langit</button></div>
      <button className="btn light rpColorButton" onClick={()=>open("atelier")}><i/>Roda warna &amp; hiasan</button>
      <div className="themeRow">{themes.map((t,i)=><button type="button" aria-pressed={!style&&theme===i} key={i} onClick={()=>modifyMany({"me:color":null,"me:theme":i})}><i style={{background:colors[i]}}>{!style&&theme===i&&<Check/>}</i>{t}</button>)}</div>
      <div className="rpSettings"><button className="btn light" onClick={()=>open("report")}><Download/>Ekspor laporan</button>
      <button className="btn light" onClick={()=>open("folder")}><CloudCheck/>Folder cadangan</button></div>
      <button className="btn light" onClick={()=>open("widgets")}><SlidersHorizontal/>Atur kartu beranda</button>
      <details className="bFold"><summary>Kata setiap tahun</summary>{[...new Set([...matching(d,"word:").map(k=>k.slice(5)),year])].sort().reverse().map(y=><button key={y} className="bEvent" onClick={()=>go(0,y+"-01-01")}>{y} · {d["word:"+y]??(y==="2027"?"Bertumbuh":"Pilih kata")}</button>)}</details>
      <label>Nama panggilan<input placeholder="Tulis nama kamu" maxLength={16} value={name} onChange={e=>put("me:name",e.target.value)}/></label>
      <label>Kata tahun {year}-ku<input maxLength={30} value={d["word:"+year]??(year==="2027"?"Bertumbuh":"")} onChange={e=>put("word:"+year,e.target.value)}/></label>
      <div className="infobox"><strong className="row"><LockKeyhole/> Planner privat · {status}</strong>
        <p>{local?"Perubahan yang menunggu sinkronisasi tersimpan sementara di browser ini. Data tersinkron ada di Supabase.":"Penyimpanan browser tidak tersedia. Tetap terhubung sampai data tersinkron."} Untuk membuka di HP atau browser lain, gunakan tautan ini dan akun planner yang sama. Tunggu status Tersinkron sebelum berpindah.</p>
        <button className="link" onClick={()=>{sync();tell("Memeriksa sinkronisasi…")}}><RotateCcw/>Sinkronkan sekarang</button></div>
      <div className="infobox"><strong className="row"><LockKeyhole/>Sandi Bloom aktif</strong><AutoLockOption ui={lockUI} useState={useState} useEffect={useEffect}/><p>Mimpi dikunci lagi saat pindah halaman atau tab browser. Untuk mengganti sandi, kunci Bloom lalu pilih Ganti sandi.</p>
      <button className="link" onClick={()=>lockNow(session)}>Kunci Bloom sekarang</button></div>
      <button className="btn" onClick={()=>open("transfer")}><LockKeyhole/>Cadangan terenkripsi (.bloom)</button>
      <label className="btn light"><Upload/>Impor file .bloom<input hidden type="file" accept=".bloom,application/octet-stream" onChange={e=>{const file=e.target.files?.[0];if(file)open("restore","",file)}}/></label>
      <a className="link" href="./MULAI-DI-SINI.html#tur" target="_blank" rel="noreferrer">Panduan dan tur fitur Bloom</a>
      <button className="btn light" onClick={()=>open("auto")}><CloudCheck/>Cadangan otomatis Google Drive</button>
      <a className="btn light" href="./drive.html" target="_blank" rel="noopener noreferrer"><CloudCheck/>Simpan cadangan ke Google Drive</a>
      <small>Cadangan JSON tidak memuat foto atau isi surat tersegel. Isi mimpi hanya disertakan jika kamu memilih unduhan lengkap. Simpan file secara pribadi.</small>
      <button className="btn light" onClick={()=>download(base.data)}><Download/>Unduh tanpa mimpi</button>
      <button className="btn light" onClick={()=>open("backup")}><LockKeyhole/>Unduh termasuk mimpi</button>
      <button className="btn light" onClick={()=>open("import")}><Upload/>Impor Rona dari JSON</button>
      <button className="btn" onClick={close}>Selesai</button>
    </>
  }
  function download(data:Data){
        const url=URL.createObjectURL(new Blob([JSON.stringify({data,version:1,date:today},null,2)],{type:"application/json"}));
        const a=document.createElement("a");a.href=url;a.download="Bloom-"+today+".json";a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
  }
  function editor(m:ModalState){
    const {kind:t,key:k="",item:v,more}=m;

    if(t==="yearpick")return <Modal title="Pilih tahun Bloom" close={close}><ChooseYear day={cal} today={today} choose={s=>go(tab,s)}/></Modal>;
    if(t==="atelier")return <Modal title="Roda warna & hiasan" close={close}><Atelier {...b} seed={colors[theme]||colors[0]} close={close}/></Modal>;
    if(t==="counts")return <Modal title="Hitung mundur" close={close}><Counts {...b}/></Modal>;
    if(t==="report")return <Modal title="Ekspor laporan" close={()=>{hide();close()}}><Report day={cal} today={today} d={d} session={session} unlocked={exposed} allow={s=>{s.exit=()=>unlock(old=>old===s?null:old);unlock(s)}} hide={hide} backup={()=>{hide();open("transfer")}}/></Modal>;
    if(t==="sky")return <Modal title="Langit Bloom" close={close}><SkyOptions {...b}/></Modal>;
    if(t==="widgets")return <Modal title="Atur beranda" close={close}><Dashboard {...b}/></Modal>;
    if(t==="unlock"||t==="restore"||t==="transfer"||t==="backup"||t==="import"){
      const end=()=>{if(t!=="unlock")hide();close()};
      if(!vault)return <Modal title="Ruang pribadi" close={close}><Password main={session} onOpen={s=>{
        s.exit=()=>{unlock(old=>old===s?null:old);setModal(prev=>prev&&["restore","transfer","backup","import","eraseDream"].includes(prev.kind)?null:prev)};
        unlock(s);if(t==="unlock")close();
      }}/></Modal>;
      if(!exposed)return <Modal title="Membuka jurnal" close={end}>{dreamCover()}</Modal>;
      if(t==="restore")return <Modal title="Pulihkan cadangan" close={end}><Restore file={v} session={session} d={d} apply={modifyMany} ok={status==="Tersinkron"}/></Modal>;
      if(t==="transfer")return <Modal title="Cadangan terenkripsi" close={end}><Transfer session={session} d={d} today={today} ok={status==="Tersinkron"}/></Modal>;
      if(t==="backup")return <Modal title="Unduh termasuk mimpi?" close={end}><div className="stack"><p>Siapa pun yang memiliki file JSON ini dapat membaca isi mimpi tanpa sandi.</p><button className="btn" onClick={()=>{download(d);end()}}>Unduh file pribadi</button></div></Modal>;
    }
    if(t==="import")return <ImportRona d={d} today={today} close={()=>{hide();close()}} apply={patch=>{modifyMany(patch);close();tell("Data digabungkan. Tunggu sampai tersinkron.")}}/>;
    if(["fast","payfast","fastplan"].includes(t))return <FastingDialog {...shared} close={close} mode={t}/>;
    const titles:Record<string,string>={moment:k?"Edit momen":"Tambah momen",step:k?"Edit langkah proyek":"Tambah langkah proyek",removeStep:"Hapus langkah proyek?",eraseDream:"Hapus cerita mimpi?",unschedule:"Hapus dari kalender?",settings:"Pengaturan",word:"Kata tahun "+year+"-ku",progress:"Progres harian",task:k?"Edit agenda":"Tambah agenda",delete:"Hapus catatan?",archive:"Hentikan pelacakan?",undo:"Batalkan catatan?",debt:more===1?"Catat utang":"Bayar qada",tracker:(k?"Edit ":"Tambah ")+(more==="habit"?"kebiasaan":"ibadah"),vision:"Papan impian",cash:"Transaksi",goal:"Target",post:"Konten",date:"Pilih tanggal"};
    const removal=["archive","undo","delete","removeStep","eraseDream","unschedule"].includes(t);
    async function submit(e:FormEvent<HTMLFormElement>){
      e.preventDefault();if(saving)return;
      const form=new FormData(e.currentTarget);
      const val=(key:string)=>String(form.get(key)||"").trim();
      fail("");
      if(t==="eraseDream"){put(k,null);put("dreamname:"+day,null);put("dreamtags:"+day,null)}
      if(t==="moment"){
        const date=val("date"),title=val("title");
        if(!title||!Core.valid(date)||date>today){fail("Isi kejadian dan pilih tanggal paling lambat hari ini.");return}
        const target="moment:"+date+":"+(k.split(":")[2]||uid());
        put(target,{...v,title,time:val("time"),date,note:val("note"),added:v?.added||Date.now()});
        if(k&&target!==k)put(k,null);
        if(date!==day)go(tab,date);
        tell("Momen tersimpan di kalender");
      }
      if(t==="unschedule")put(k,{...d[k],date:"",time:""});
      if(t==="removeStep")put(k,{...v,archived:true});
      if(t==="step"){
        if(val("time")&&!val("date")){fail("Isi tanggal untuk menjadwalkan jam ini.");return}
        const stepKey=k||"thesis:"+uid();
        put(stepKey,{...v,group:+val("group"),key:stepKey,title:val("title"),date:val("date"),time:val("time"),note:val("note"),added:v?.added||Date.now()});
        if(val("date")&&[0,1].includes(tab))go(tab,val("date"));
        tell(val("date")?"Langkah ditambahkan ke kalender":"Langkah proyek disimpan");
      }
      if(t==="word")put("word:"+year,val("title"));
      if(t==="date"){go(tab,val("date"));if(tab===1)setCalendar(val("date"))}
      if(t==="delete"){
        if(v?.photo){
          save(true);
          try {
            const r=await call(session,"/api/photo?id="+v.photo,{method:"DELETE",headers:{"X-Bloom":"1"}});
            if(!r.ok) throw Error();
          }catch{fail("Foto belum terhapus. Periksa koneksi, lalu coba lagi.");save(false);return}
          save(false);
        }
        put(k,null)
      }
      if(t==="archive")put(k,{...d[k],name:v.name,end:day});
      if(t==="undo"&&!v.legacy)put(k,null);
      if(t==="undo"&&v.legacy){
        const remaining=(d[k]||[]).filter((e:Entry)=>e.id!==v.id);
        if(v.i===5&&remaining.reduce((n:number,e:Entry)=>n+e.qty,0)<0){fail("Sisa utang akan menjadi negatif. Batalkan catatan pembayaran terkait dahulu.");return}
        put(k,remaining)
      }
      if(t==="tracker"){
        const next=k||"def:"+more+":"+uid();
        put(next,{...(k?d[k]:{start:day}),name:val("title")})
      }
      if(t==="debt"){
        const i=5,qty=Number(val("qty"))*more;
        if(!Number.isInteger(qty)||qty===0||debt[i]+qty<0){fail("Masukkan jumlah bulat sesuai sisa utangmu.");return}
        const next="debt:"+i;
        put(next,[...d[next]||[],{qty,day:val("date"),note:val("note"),id:uid(),created:Date.now()}]);
        tell(more>0?"Utang dicatat":"Pembayaran qada dicatat")
      }
      if(["task","goal","cash","post","vision"].includes(t)){
        const item:any={...v,title:val("title"),date:val("date"),added:v?.added||Date.now(),note:val("note")};
        if(t==="task"){item.time=val("time");item.category=+val("category")}
        if(t==="cash")item.category=val("category");
        if(t==="cash"){item.amount=+val("amount");item.sign=+val("sign")}
        if(t==="post")item.state=val("state");
        if(t==="vision"){
          const f=form.get("picture") as File;
          if(f?.size){
            save(true);
            try{item.photo=await photo(f,session)}
            catch{fail("Foto belum bisa diunggah. Periksa koneksi atau coba gambar lain.");save(false);return}
            save(false)
          }
        }
        const next=t==="task"?"task:"+item.date+":"+(k.split(":")[2]||uid()):k||t+":"+uid();
        if(t==="task"&&!k&&val("repeat")){
          const kind=val('repeat'),count=Math.max(1,Math.min(366,Number(val('number')))),patch:Data={};
          for(let i=0;i<count;i++){
            let date=move(item.date,i*(kind==='week'?7:1));
            if(kind==='year'||kind==='month'){
              const start=monthMove(item.date,i*(kind==='year'?12:1)),last=from(move(monthMove(start,1),-1)).getDate();
              date=start.slice(0,8)+pad(Math.min(last,+item.date.slice(-2)))
            }
            if(!Core.valid(date)){fail("Tanggal berulang di luar rentang kalender.");return}
            patch["task:"+date+":"+uid()]={...item,date};
          }modifyMany(patch)
        }else{put(next,item);if(k&&k!==next)put(k,null)}
        if((t==="task"&&item.date!==day)||(t==="cash"&&!item.date.startsWith(month)))go(tab,item.date);
      }
      setModal(null);
    }
    return <Modal key={t+k} title={titles[t]} close={close}>
      {t==="settings"?<div className="stack">{settings()}</div>:t==="progress"?<div className="stack">
        <Meter pct={p.pct}/><b>{p.completed} dari {p.total} selesai · {p.pct}%</b>
        <p>Posisi kelinci dihitung dari agenda, salat wajib, dan kebiasaan harianmu. Ibadah tambahan tetap mendapat poin.</p>
        <div className="line">Agenda <b>{tasks.filter(k=>d[k].done).length} / {tasks.length}</b></div>
        <div className="line">Salat <b>{onRest?"Jeda":salat+" / 5"}</b></div>
        <div className="line">Kebiasaan <b>{done("habit",habs)} / {habs.length}</b></div>
        <button className="btn" onClick={()=>{go(2);close()}}>Lihat perjalanan</button>
      </div>:<form onSubmit={submit} className="stack">
        {t==="moment"&&<>
          <label>Momen yang terjadi<input name="title" maxLength={300} required defaultValue={v?.title||""} placeholder="Misalnya, makan siang bareng Ibu"/></label>
          <div className="fields"><label>Tanggal<input type="date" required min="1900-01-01" max={today} defaultValue={v?.date||day} name="date"/></label>{labelInput("Jam (opsional)","time",v?.time||"","time",false)}</div>
          <label>Cerita selengkapnya (opsional)<textarea name="note" rows={5} maxLength={20000} defaultValue={v?.note||""} placeholder="Apa yang paling kamu ingat?"/></label>
          {k&&<button type="button" className="link" onClick={()=>del(k)}><Trash2/>Hapus momen</button>}
        </>}
        {t==="eraseDream"&&<p>Cerita pada {fmt(v)} akan dihapus dari jurnal di semua perangkatmu.</p>}
        {t==="unschedule"&&<p>“{v.title}” tetap tersimpan di proyek tanpa tanggal dan jam.</p>}
        {t==="removeStep"&&<p>“{v.title}” akan dihapus dari proyek dan kalender.</p>}
        {t==="step"&&<>
          {labelInput("Langkah proyek","title",v.title)}
          <label>Tahap<select name="group" defaultValue={v.group}>{(projectInfo(d,v?.project||'petasa').groups as string[]).map((s,i)=><option key={i} value={i}>{s}</option>)}</select></label>
          <div className="fields">{labelInput("Tanggal (opsional)","date",v.date||"","date",false)}{labelInput("Jam (opsional)","time",v.time||"","time",false)}</div>
          <small>Isi tanggal agar langkah ini otomatis muncul di agenda dan kalender.</small>
          <label>Catatan<textarea rows={3} name="note" defaultValue={v.note||""} maxLength={1500}/></label>
          {k&&<button type="button" className="link" onClick={()=>open("removeStep",k,v)}><Trash2/>Hapus langkah</button>}
        </>}
        {t==="word"&&<label>Satu kata yang ingin kamu bawa sepanjang tahun<input name="title" defaultValue={word} required maxLength={30}/></label>}
        {t==="date"&&<>{labelInput("Tanggal","date",day,"date")}<button type="button" className="link" onClick={()=>{go(tab,today);close()}}>Kembali ke hari ini</button></>}
        {t==="archive"&&<p>“{v.name}” tidak akan muncul lagi mulai {fmt(day)}. Riwayat sebelumnya tetap tersimpan.</p>}
        {t==="delete"&&<p>“{v.title}” akan dihapus dari planner di semua perangkatmu.</p>}
        {t==="undo"&&<p>Catatan {v.s} sebanyak {Math.abs(v.qty)} {v.i===5?"hari":"kali"} pada {fmt(v.day)} akan dihapus dan {v.i===5?"saldo puasa":"total qada salat"} dihitung ulang.</p>}
        {t==="debt"&&<>
          <div className="count">Puasa · Sisa {debt[5]} hari</div>
          <div className="fields">{labelInput("Jumlah hari","qty",1,"number")}<label>Tanggal<input type="date" name="date" max={today} defaultValue={day>today?today:day} required/></label></div>
          {labelInput("Catatan (opsional)","note","","text",false,"Misalnya, Ramadan 2026")}
          {more===1&&<small>Untuk saldo awal, masukkan seluruh sisa utang yang belum kamu ganti.</small>}
        </>}
        {t==="tracker"&&<>{labelInput("Nama","title",v?.name)}<small>{k?"Nama akan diperbarui di seluruh riwayat.":"Diulang setiap hari mulai "+fmt(day)+"."}</small></>}
        {["task","goal","cash","post","vision"].includes(t)&&<>
          {labelInput(t==="task"?"Apa rencanamu?":t==="cash"?"Keterangan":"Judul","title",v?.title)}
          {t==="task"&&<><label>Kategori<select name="category" defaultValue={v?.category??0}>{categories.map((n,i)=><option key={i} value={i}>{n}</option>)}</select></label>
          {!k&&<><div className="fields"><label>Ulangi<select name="repeat"><option value="">Sekali</option><option value="day">Harian</option><option value="week">Mingguan</option><option value="month">Bulanan</option><option value="year">Tahunan / ulang tahun</option></select></label><label>Jumlah termasuk hari pertama<input type="number" name="number" min="1" max="366" required defaultValue={4}/></label></div><small>Setiap pengulangan bisa diubah dan dicentang sendiri.</small></>}</>}
          {t==="cash"&&<label>Kategori<select name="category" defaultValue={v?.category||"Lainnya"}>{expenses.map(c=><option key={c}>{c}</option>)}</select></label>}
          {t==="cash"&&<div className="fields"><label>Jenis<select defaultValue={v?.sign||-1} name="sign"><option value={-1}>Pengeluaran</option><option value={1}>Pemasukan</option></select></label>{labelInput("Jumlah (Rp)","amount",v?.amount,"number")}</div>}
          {t!=="vision"&&<div className="fields">{labelInput(t==="goal"?"Tenggat (opsional)":"Tanggal","date",v?.date??(t==="goal"?"":day),"date",t!=="goal")}{t==="task"&&labelInput("Jam (opsional)","time",v?.time,"time",false)}
            {t==="post"&&<label>Status<select name="state" defaultValue={v?.state}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>}</div>}
          {t==="vision"&&!v?.photo&&<label>Foto (opsional)<input type="file" name="picture" accept="image/jpeg,image/png,image/webp"/></label>}
          {t!=="cash"&&<label>Catatan (opsional)<textarea name="note" maxLength={1500} rows={3} defaultValue={v?.note||""}/></label>}
        </>}
        {k&&["task","step"].includes(t)&&conversion(k)}
        {error&&<p role="alert">{error}</p>}
        <div className="row end"><button type="button" className="btn light" onClick={close}>Batal</button><button disabled={saving} type="submit" className="btn">{saving?"Menyimpan…":removal?(t==="archive"?"Hentikan":"Hapus"):t==="date"?"Buka":t==="debt"&&more<0?"Bayar qada":"Simpan"}</button></div>
      </form>}
    </Modal>
  }
  function page(){
    switch(tab){
      case 0:{
        const hidden=d['home:hidden']||[12,13,14,15,16],moon=phaseFor(day,sky.zone);
        const cards=[agenda(),worship(),moments(true),journal(),dream(),checks("habit",true),<CycleCard {...shared}/>,<FastingCard {...shared} open={open}/>,thesis(true),<section className="card"><Title icon={BookMarked} title="Jurnal harian"/><button className="ronaRow" onClick={()=>go(15)}><RonaPic n={0}/><span><b>Baca semua catatan</b><small>Momen, perasaan, tidur, dan ibadah</small></span><ChevronRight/></button><button className="link" onClick={()=>go(17)}>Lihat statistik bulanan <ChevronRight/></button></section>,<PrayerPanel {...b}/>,<Upcoming {...b}/>,<Focus {...b} short/>,<Weather key={sky.city} {...b}/>,<section className="card stack"><h2><MoonStar/> {moon.name}</h2><b>{moon.percent}% tersinari · {fmt(day)}</b><button className="link" onClick={()=>go(24)}>Kalender langit</button></section>,<Shopping {...b} short/>,<Timeline {...b} short/>];
        return <>{landscape()}<DayBar {...b}/><Nearest {...b}/>{choice&&<button className="card bPin" onClick={()=>go(29)}>{choice.photo&&<SafeImage session={session} id={choice.photo} alt=""/>}{choice.title}</button>}
        <Highlights {...keeps}/><div className="grid">{widgetOrder(d).filter(i=>!hidden.includes(i)).map(i=><div className="bCell" key={i}>{cards[i]}</div>)}</div>
        <button className="link" onClick={()=>open('widgets')}><SlidersHorizontal/>Atur beranda</button></>
      }
      case 1:return <>{calendarSwitch()}{monthGrid()}<div className="line"><h2>{fmt(day)}</h2><button className="link" onClick={()=>go(0,day)}>Buka agenda <ChevronRight/></button></div><div className="grid">{agenda()}{worship()}</div></>;
      case 2:return journey();
      case 3:return records("goal");
      case 4:return records("vision");
      case 5:return <><PrayerPanel {...b} full/>{worship(true)}<FastingCard {...shared} open={open}/><div className="grid">{checks("extra")}<div className="vertical">
        <section className="card"><Title icon={BookHeart} title="Utang & qada"/><p className="hint">Sudah qada salat {qadaTotal} kali. Sisa salat tercatat {dues.total} kali, termasuk {dues.priority} prioritas. Sisa utang puasa {debt[5]} hari.</p><button className="btn light" onClick={()=>go(6)}>Kelola catatan</button></section>
        <section className="card"><Title icon={BookOpen} title="Catatan ibadah"/>{note("worship:"+day,"Bacaan terakhir, doa, atau refleksi…")}</section>
      </div></div><Islam {...b}/>{recordMonth()}</>;
      case 6:return debts();
      case 7:return <div className="grid">{checks("habit")}<section className="card"><Title icon={CalendarCheck} title="Tujuh hari terakhir"/>{Array.from({length:7},(_,i)=>{const s=move(day,-i),a=trackers(d,"habit",s),n=a.filter(t=>d["habit:"+s+":"+t.id]).length;return <div className="line item" key={s}><span>{fmt(s,{weekday:"short",day:"numeric",month:"short"})}</span><Meter pct={a.length?100*n/a.length:0}/><strong>{n}/{a.length}</strong></div>})}</section></div>;
      case 8:return <>{records("cash")}<Expenses {...b}/></>;
      case 9:return health();
      case 10:return records("post");
      case 11:return reflection();
      case 12:return thesis();
      case 13:return exposed?<><div className="line"><small>Terkunci lagi saat kamu pergi dari sini.</small><button className="btn light" onClick={hide}><LockKeyhole/>Kunci mimpi</button></div><Dreams {...shared}/></>:<section className="card dreamCard">{dreamCover()}</section>;
      case 14:return <CyclePage {...shared}/>;
      case 15:return <DailyLog {...shared} d={base.data} open={open}/>;
      case 16:return <>{calendarSwitch()}{monthGrid(true)}<div className="line"><h2>{fmt(day)}</h2><button className="link" onClick={()=>go(0,day)}>Buka beranda <ChevronRight/></button></div><div className="grid">{moments()}{day<=today&&journal()}</div></>;
      case 17:return <Statistics {...shared} d={base.data}/>;
      case 18:return <Collection {...keeps} photos/>;
      case 19:return <Letters {...keeps}/>;
      case 20:return <Collection {...keeps} photos={false}/>;
      case 21:return <Monthly {...keeps}/>;
      case 22:return <Wrapped {...keeps}/>;
      case 23:return <OnThisDay {...keeps}/>;
      case 24:return <Observatory {...b} d={network.active}/>;
      case 25:return <Study {...b}/>;
      case 26:return <Shopping {...b}/>;
      case 27:return <Shows {...b}/>;
      case 28:return <Timeline {...b}/>;
      case 29:return <Desk {...b}/>;
    }
  }
  const ok=status==="Tersinkron",waiting=status.startsWith("Menyimpan");
  return <div style={style} className={"app theme"+(style?0:theme)+((style?d["me:dark"]:theme>=14)?" nightB":"")}>
    {side&&<button aria-label="Tutup menu" className="scrim" onClick={()=>setSide(false)}/>}
    <aside className={side?"expanded":""}>
      <div className="brand"><button className="rpHome" aria-label="Bloom hari ini" onClick={()=>go(0,today)}><Bow/><strong>Bloom</strong></button>
        <button className="rpYearButton" title="Pilih tahun" aria-label="Pilih tahun Bloom" onClick={()=>open("yearpick")}><span>{skyYear}</span></button>
        <Garland n={d["me:decor"]} side="rpRibbon"/>
      </div>
      <button className="navitem prefs bPref" onClick={()=>open("settings")}><Settings2/>Pengaturan</button>
      <button className="navitem rpNav" onClick={()=>open("counts")}><CalendarHeart/>Momen penting</button>
      <nav>{menus.map((list,i)=><div key={i}>
        <p>{["Harianku","Rencana","Kenangan","Ruangku"][i]}</p>
        {list.map(n=>{const [name,I]=tabs[n];return <button className={"navitem "+(n===tab?"active":"")} aria-current={n===tab?"page":undefined} key={name} onClick={()=>go(n,n===0?today:undefined)}><I/><span>{n===12?project.title:name}</span>{n===tab&&<Heart className="tiny"/>}</button>})}
      </div>)}</nav>
      <div className="mascot"><img src="./public/hug.webp" alt=""/></div>

    </aside>
    <main>
      <header>
        <button className="icon mobile" onClick={()=>setSide(true)} aria-label="Buka menu"><Menu/></button>
        <div className="daypicker">
          <button className="icon" aria-label="Hari sebelumnya" onClick={()=>go(tab,move(day,-1))}><ChevronLeft/></button>
          <button className="date" onClick={()=>open("date")}><CalendarDays/><span>{fmt(day,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span><span>{fmt(day,{weekday:"short",day:"numeric",month:"short",year:"numeric"})}</span></button>
          <button className="icon" aria-label="Hari berikutnya" onClick={()=>go(tab,move(day,1))}><ChevronRight/></button>
        </div>
        {day!==today&&<button className="link back" onClick={()=>go(tab,today)}>Hari ini</button>}
        <div className="tools">
          <button onClick={()=>open("settings")} className={"sync "+(ok||waiting?"":"warning")} aria-label={status} title={status}>{ok?<CloudCheck/>:waiting?<LoaderCircle/>:<CloudOff/>}<span>{status}</span></button>
          <button className="icon lockNow" title="Kunci Bloom" aria-label="Kunci Bloom" onClick={()=>lockNow(session)}><LockKeyhole/></button>
          <button className="icon theme" onClick={()=>open("settings")} aria-label="Pilih tema"><Palette/></button>
          <button className="profile" onClick={()=>open("settings")} aria-label="Profil dan pengaturan"><i><img alt="" src="./public/face.webp"/></i><ChevronDown/></button>
        </div>
      </header>
      {(!local||(!ok&&!waiting))&&<button className="statusbar" onClick={()=>sync()}>{status} · {!local?"Penyimpanan browser tidak tersedia. ":""}Ketuk untuk sinkron ulang.</button>}
      <article>
        {tab!==0&&<div className="heading"><h1>{tab===1?"Kalender rencana":tab===12?project.title:tabs[tab][0]}</h1><Garland n={d["me:decor"]} side="rpHeading"/><span>{tab===8?monthTitle(day):tab===2?year:""}</span></div>}
        {page()}
      </article>
    </main>
    <FolderBackup session={session} data={base.data} dreams={exposed?secret.data:null} ok={ok} today={today} opened={modal?.kind==="folder"} open={()=>open("folder")} close={close}/>
    <AutoBackup session={session} data={base.data} dreams={exposed?secret.data:null} ok={ok} today={today} opened={modal?.kind==="auto"} open={()=>open("auto")} close={close}/>
    {modal&&modal.kind!=="folder"&&modal.kind!=="auto"&&editor(modal)}
    {conflict&&<Modal title="Dua perubahan berbeda" close={()=>{}}><div className="stack">
      <p>Catatan yang sama juga berubah di perangkat lain. Pilih versi yang ingin disimpan.</p>
      <label>Di browser ini<pre>{describe(conflict,d[conflict])}</pre></label>
      <label>Di akunmu<pre>{describe(conflict,JSON.parse(getRemote(conflict)||"null"))}</pre></label>
      <button className="btn" onClick={()=>resolve(true)}>Simpan versi browser ini</button>
      <button className="btn light" onClick={()=>resolve(false)}>Gunakan versi akun</button>
    </div></Modal>}
    {notice&&!modal&&<div role="status" className="toast">{notice}</div>}
  </div>
}
