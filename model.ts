import type {Data} from "./store";
export const prayers=["Subuh","Zuhur","Asar","Magrib","Isya"];
export const types=[...prayers,"Puasa"];
export const extras=["Tilawah Al-Qur’an","Zikir pagi","Zikir petang","Salat Duha","Salat Tahajud","Sedekah","Puasa"];
export const habits=["Minum air","Baca buku","Olahraga"];
export const moods=["Sedih","Lesu","Biasa","Senang","Bahagia","Tenang","Kesal","Lelah"];
export const dayKey=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
export const from=(s:string)=>new Date(s+"T12:00:00");
export function move(s:string,days:number){const d=from(s);d.setDate(d.getDate()+days);return dayKey(d)}
export function monthMove(s:string,n:number){const d=from(s);d.setDate(1);d.setMonth(d.getMonth()+n);return dayKey(d)}
export function fmt(s:string,opts:Intl.DateTimeFormatOptions={day:"numeric",month:"long",year:"numeric"}){return from(s).toLocaleDateString("id-ID",opts)}
export const uid=()=>crypto.randomUUID();
export const rupiah=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
export const matching=(d:Data,prefix:string)=>Object.keys(d).filter(k=>k.startsWith(prefix)&&d[k]!=null);
export function trackers(d:Data,group:string,day:string){
  const defs=group==="habit"?habits:extras;
  const make=(id:string)=>{const key="def:"+group+":"+id;return {key,id,name:defs[Number(id)]||"",...d[key]}};
  return [...defs.map((_,i)=>make(String(i))),...matching(d,"def:"+group+":").filter(k=>k.split(":")[2].length>2).map(k=>make(k.split(":")[2]))].filter(v=>(!v.start||v.start<=day)&&(!v.end||v.end>day));
}
export function taskKeys(d:Data,s:string){
  return [...matching(d,"task:"+s+":"),...matching(d,"thesis:").filter(k=>d[k].date===s&&!d[k].archived)].sort((a,b)=>(d[a].time||"24").localeCompare(d[b].time||"24")||d[a].added-d[b].added);
}
export function prayerCount(d:Data,s:string){
  return prayers.filter((_,i)=>d["salat:"+s+":"+i]).length;
}
export function progress(d:Data,s:string){
  const tasks=taskKeys(d,s),h=trackers(d,"habit",s);
  const skip=d["rest:"+s], salat=skip?0:prayerCount(d,s);
  const completed=tasks.filter(k=>d[k].done).length+h.filter(t=>d["habit:"+s+":"+t.id]).length+salat;
  const total=tasks.length+h.length+(skip?0:5);
  return {completed,total,pct:total?Math.round(100*completed/total):0};
}
export function stats(d:Data,today:string){
  const dates=new Set<string>();let points=0;
  for(const [k,v] of Object.entries(d)){
    const [type,id]=k.split(":");const day=type==="thesis"?v?.date:id;if(!v||!day||v.archived||day>today)continue;
    if(((type==="task"||type==="thesis")&&v.done)||["salat","extra","habit"].includes(type)){
      dates.add(day);points+=10;
    }
  }
  let s=dates.has(today)?today:move(today,-1),streak=0;
  while(dates.has(s)){streak++;s=move(s,-1)}
  return {points,streak,level:1+Math.floor(points/200),dates};
}
export type Entry={id:string,day:string,qty:number,note:string};
export function balances(d:Data){
  return types.map((_,i)=>(d["debt:"+i]||[]).reduce((n:number,e:Entry)=>n+e.qty,0));
}

// Every quick tap has its own record so taps on two devices can sync independently.
export type QadaRecord={i:number;qty:number;day:string;created:number;note:string;id:string;key:string;s:string;legacy:boolean};
export function qadaRecords(d:Data):QadaRecord[]{
  const old=types.flatMap((s,i)=>(d["debt:"+i]||[]).map((entry:Entry)=>({...entry,s,i,key:"debt:"+i,legacy:true})));
  const newer=matching(d,"qada:").map(key=>({...d[key],key,s:prayers[d[key].i],legacy:false}));
  return [...old,...newer].filter(e=>typeof e.day==="string"&&Number.isFinite(e.qty)).sort((a,b)=>b.day.localeCompare(a.day)||b.created-a.created);
}
export function qadaCounts(entries:QadaRecord[],date?:string){
  return prayers.map((_,i)=>entries.reduce((n,e)=>n+(e.i===i && (!e.legacy||e.qty<0) && (!date||date===e.day)?Math.abs(e.qty):0),0));
}
export const stages=[
  {title:"Proposal & sempro",items:["Rapikan latar belakang dan kebaruan PETASA","Selaraskan tujuan, indikator, dan metode ADDIE","Siapkan slide dan latihan presentasi","Seminar proposal dan revisi"]},
  {title:"Pengembangan PETASA",items:["Tuntaskan Misi 1 · Misteri Planet Layak Huni","Tuntaskan Misi 2 · Bumi dan Satelitnya","Tuntaskan Misi 3 · Matahari dan Pranata Mangsa","Uji navigasi Construct 3 dan web pendukung"]},
  {title:"Instrumen & validasi",items:["Selaraskan kisi-kisi, soal, dan LKPD dengan pendekatan PBL","Kumpulkan penilaian lima validator","Analisis Aiken’s V dan revisi produk","Uji coba instrumen dan analisis butir"]},
  {title:"Penelitian di sekolah",items:["Urus izin dan jadwal di sekolah penelitian","Laksanakan pretest kelas VII","Laksanakan pembelajaran dan dokumentasikan kegiatan","Laksanakan posttest dan periksa kelengkapan data"]},
  {title:"Analisis & penulisan",items:["Analisis keterampilan pemecahan masalah","Analisis keterampilan berpikir sistem","Tulis hasil dan pembahasan Bab IV","Tuntaskan Bab V, daftar pustaka, dan lampiran"]},
  {title:"Sidang & wisuda",items:["Ajukan naskah dan siapkan presentasi sidang","Sidang tesis","Selesaikan revisi dan unggah naskah akhir","Yudisium dan wisuda"]}
];
export function thesisSteps(d:Data){
  const base=stages.flatMap((stage,group)=>stage.items.map((title,i)=>({key:"thesis:"+group+"-"+i,group,title})));
  const keys=new Set(base.map(x=>x.key));
  const custom=matching(d,"thesis:").filter(k=>!keys.has(k)).map(key=>({key,title:d[key].title,group:d[key].group}));
  return [...base,...custom].map(x=>({done:false,date:"",time:"",note:"",...x,...d[x.key],key:x.key})).filter(x=>!x.archived);
}
export function dreamEntries(d:Data){
  return matching(d,"dream:").filter(k=>d[k].trim()).sort().reverse().map(key=>({day:key.slice(6),text:String(d[key])}));
}

// A new outstanding balance is never offset by a payment logged before it existed.
export type Due={id:string,i:number,day:string,qty:number,priority:boolean,note:string,created:number};
export function prayerDues(d:Data,entries=qadaRecords(d)){
  const paid=new Map<string,number>();
  for(const e of entries){
    const ref=(e as QadaRecord&{due?:string}).due;
    if(ref)paid.set(ref,(paid.get(ref)||0)+1);
  }
  const list=matching(d,"owed:").map(key=>{
    const x=d[key] as Due,done=paid.get(x.id)||0;
    return {...x,key,done,left:Math.max(0,x.qty-done)}
  }).sort((a,b)=>Number(b.priority)-Number(a.priority)||a.day.localeCompare(b.day)||a.created-b.created||a.key.localeCompare(b.key));
  const sum=(i:number,flag=false)=>list.reduce((n,x)=>n+((i<0||x.i===i)&&(!flag||x.priority)?x.left:0),0);
  return {list,total:sum(-1),priority:sum(-1,true),sum,next:(i:number,s:string)=>list.find(x=>x.i===i&&x.day<=s&&x.left>0)};
}
