import {Core} from "./rona-core.js";
import type {Data} from "./store";
export {Core};
export type Period={start:string,end:string|null,note:string};
export const feelings=["Sedih","Lesu","Biasa","Senang","Bahagia","Tenang","Kesal","Lelah"];
export const faces=[3,-1,2,0,0,1,4,5];
export function cycleState(d:Data){
  return {periods:(d["cycle:periods"]||[]) as Period[],profile:d["cycle:profile"]||{cycle:28,length:5}};
}
export function periodsWith(periods:Period[],p:Period,old:string,today:string){
  if(!Core.valid(p.start)||p.start>today||p.end!==null&&(!Core.valid(p.end)||p.end<p.start||p.end>today))throw Error("Periksa tanggal mulai dan selesai. Keduanya paling lambat hari ini.");
  const rest=periods.filter(x=>x.start!==old);
  if(rest.some(x=>Core.overlap(x,p)))throw Error("Rentang ini bertumpuk dengan catatan lain. Edit atau akhiri periode sebelumnya dahulu.");
  return [...rest,p].sort((a,b)=>a.start.localeCompare(b.start));
}
export function momentKeys(d:Data,day:string){
  return Object.keys(d).filter(k=>k.startsWith("moment:"+day+":")&&d[k]).sort((a,b)=>(d[a].time||"24").localeCompare(d[b].time||"24")||d[a].added-d[b].added);
}
export function dreamList(d:Data){
  return Object.keys(d).filter(k=>k.startsWith("dream:")&&d[k]?.trim()).sort().reverse().map(key=>{
    const [,day]=key.split(":");
    return {key,day,story:String(d[key]),title:String(d["dreamname:"+key.slice(6)]||""),hours:d["health:"+day+":0"]??""};
  });
}
export function fastingKind(d:Data,day:string){
  return d["fasting:"+day] || (d["extra:"+day+":6"]?"Lainnya":"");
}
export function fastBalance(d:Data,today:string){
  const plan=d["fastplan:ramadan"];
  const transactions=(d["debt:5"]||[]) as {id:string,qty:number,day:string}[];
  const from=plan?.from||"";
  const included=new Set(plan?.included||[]);
  const paidOld=transactions.filter(t=>t.qty<0&&t.day>=from&&t.day<=today);
  const total=transactions.filter(t=>t.qty>0&&!included.has(t.id)).reduce((n,t)=>n+t.qty,plan?.total??0);
  const manualDates=new Set(paidOld.map(t=>t.day));
  const dates=Object.keys(d).filter(k=>k.startsWith("fasting:")&&d[k]==="Qada").map(k=>k.slice(8)).filter(day=>day<=today&&day>=from&&!manualDates.has(day)).sort().reverse();
  const paid=dates.length+paidOld.reduce((n,t)=>n-t.qty,0);
  return {total,from,dates,paid,left:Math.max(0,total-paid),manualDates,configured:!!plan||transactions.some(t=>t.qty>0)};
}
export function ronaImport(input:unknown,d:Data,today:string){
  const r:any=Core.parseBackup(input);
  const add:Data={};let skipped=0;
  function include(k:string,v:any){
    if(v===null||v===undefined||v==="")return;
    if(d[k]!=null&&d[k]!==""){skipped++;return}
    add[k]=v;
  }
  let periods=cycleState(d).periods;
  const oldLength=periods.length;
  for(const p of r.periods){
    if(p.start>today||p.end>today||periods.some(other=>Core.overlap(other,p))){skipped++;continue}
    periods=[...periods,p];
  }
  if(periods.length>oldLength)add["cycle:periods"]=periods.sort((a,b)=>a.start.localeCompare(b.start));
  if(!oldLength)include("cycle:profile",{cycle:r.profile.cycle,length:r.profile.length});
  if(r.profile.name)include("me:name",r.profile.name.slice(0,16));
  if(r.qada){
    if(!(d["debt:5"]||[]).length&&!d["fastplan:ramadan"])include("fastplan:ramadan",{...r.qada,included:[]});
    else skipped++;
  }
  for(const [s,v] of Object.entries(r.days) as [string,any][]){
    if(s>today){skipped++;continue}
    if(v.mood)include("mood:"+s,feelings.indexOf(v.mood));
    if(v.aktivitas){
      v.aktivitas.items.forEach((a:any,i:number)=>{
        const existing=momentKeys(d,s).some(k=>d[k].title===a.text&&d[k].time===a.time);
        if(existing){skipped++;return}
        include("moment:"+s+":rona-"+i,{title:a.text,time:a.time,date:s,note:"",added:i});
      });
      include("journal:"+s,v.aktivitas.note);
    }
    if(v.mimpi){
      include("dream:"+s,v.mimpi.story);
      include("health:"+s+":0",v.mimpi.hours);
    }
    if(v.salat){
      v.salat.done.forEach((pr:string)=>include("salat:"+s+":"+Core.prayers.indexOf(pr),true));
      if(v.salat.excused)include("rest:"+s,true);
      include("worship:"+s,v.salat.note);
    }
    if(v.puasa){
      if(d["fasting:"+s]==null&&d["extra:"+s+":6"]==null){
        include("fasting:"+s,v.puasa.kind);
        if(Core.fasts.slice(0,5).includes(v.puasa.kind))include("extra:"+s+":6",true);
      }else skipped++;
      include("fastnote:"+s,v.puasa.note);
    }
  }
  if(Object.values(add).some(v=>JSON.stringify(v).length>290000))throw Error("Catatan terlalu besar. Impor dalam beberapa bagian.");
  return {add,skipped,periods:periods.length-oldLength,days:Object.keys(r.days).length};
}
export function journalRows(d:Data,today:string){
  const dates=new Set<string>();
  const dreams= dreamList(d),moments=new Map<string,any[]>();
  for(const [key,value] of Object.entries(d)){
    const [type,s]=key.split(":"); if(value==null||s>today||!Core.valid(s))continue;
    dates.add(s);
    if(type==="moment"){const items=moments.get(s)||[];items.push(value);moments.set(s,items)}
  }
  const byDate=new Map<string,string[]>();
  for(const x of dreams){const arr=byDate.get(x.day)||[];arr.push([x.title,x.story].filter(Boolean).join(" · "));byDate.set(x.day,arr)}
  return [...dates].sort().reverse().map(s=>{
    const active=(moments.get(s)||[]).sort((a,b)=>(a.time||"24").localeCompare(b.time||"24"));
    const mood=d["mood:"+s],sleep=d["health:"+s+":0"],kind=fastingKind(d,s);
    const prayers=Core.prayers.filter((_:string,i:number)=>d["salat:"+s+":"+i]);
    const labels=[
      feelings[mood]||"",
      [...active.map(x=>[x.time,x.title,x.note].filter(Boolean).join(" · ")),d["journal:"+s],d["thanks:"+s]].filter(Boolean).join("\n"),
      [...byDate.get(s)||[],sleep!=null&&sleep!==""?"Tidur "+sleep+" jam":""].filter(Boolean).join("\n"),
      [prayers.join(", "),d["rest:"+s]?"Berhalangan":"",d["worship:"+s]].filter(Boolean).join("\n"),
      [kind,d["fastnote:"+s]].filter(Boolean).join("\n")
    ];
    return {day:s,labels,mood,kind,prayers,hasDream:byDate.has(s),moments:active.length};
  }).filter(row=>row.labels.some(Boolean));
}
