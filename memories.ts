import type {Data} from "./store";
export function linkedMemory(d:Data,key:string){
 const ref=key.split(":").at(-1);
 return Object.keys(d).find(k=>k.startsWith("moment:")&&d[k]?.origin===key.split(":")[0]+":"+ref);
}
export function toMemory(d:Data,key:string,item:any,today:string){
 if(linkedMemory(d,key)||!item?.date||item.date>today)return {};
 const origin=key.split(":")[0]+":"+key.split(":").at(-1);
 const target="moment:"+item.date+":from-"+origin.replace(":","-");
 return {[key]:{...item,done:true},[target]:{title:item.title,date:item.date,time:item.time||"",note:item.note||"",origin,added:Date.now()}};
}
export function lastYear(day:string){
 const date=(Number(day.slice(0,4))-1)+day.slice(4);
 return new Date(date+"T00:00:00Z").toISOString().slice(0,10)===date?date:"";
}
export function series(d:Data,group:string,prefix:string,until:string){
 return Object.keys(d).filter(k=>k.startsWith(group+":")&&d[k]?.date?.startsWith(prefix)&&d[k].date<=until)
   .map(key=>({...d[key],key})).sort((a,b)=>b.date.localeCompare(a.date)||b.added-a.added);
}
export function recap(d:Data,prefix:string,until:string){
 const moments=series(d,"moment",prefix,until),wins=series(d,"win",prefix,until),photos=series(d,"memory",prefix,until);
 const tasks=[...series(d,"task",prefix,until),...series(d,"thesis",prefix,until)].filter(t=>t.done&&!t.archived);
 const days=new Set<string>([...tasks,...moments,...wins,...photos].map(x=>x.date));
 const feelings=Array(8).fill(0) as number[];
 let habits=0,thanks=0;
 for(const [key,v] of Object.entries(d)){
   const [type,date]=key.split(":");if(!date||!date.startsWith(prefix)||date>until||!/^\d{4}-\d\d-\d\d$/.test(date))continue;
   if(type==="mood"&&typeof v==="number"){feelings[v]++;days.add(date)}
   if(!v)continue;
   if(type==="habit")habits++;
   if(type==="thanks"&&v.trim())thanks++;
   if(["habit","thanks","journal","salat","extra","fasting"].includes(type))days.add(date);
 }
 const peak=Math.max(...feelings),mood=feelings.map((n,i)=>i).filter(i=>peak&&feelings[i]===peak);
 let most=0,streak=0,previous=0;
 const months=Array(12).fill(0);
 for(const s of [...days].sort()){
   months[Number(s.slice(5,7))-1]++;
   const m=Date.parse(s);streak=m-previous===86400000?streak+1:1;
   most=Math.max(streak,most);previous=m;
 }
 return {moments,wins,photos,tasks,days:days.size,habits,thanks,feelings,mood,peak,most,months};
}
const topics:Record<string,string[]>={
 Keluarga:["ibu","ibuk","ayah","bapak","adik","kakak","mama","papa","nenek","kakek","keluarga"],
 Pendidikan:["kampus","sekolah","kuliah","kelas","tesis","sempro","ujian","dosen","wisuda","skripsi"],
 Pertemanan:["teman","sahabat","bestie"],Perjalanan:["liburan","kereta","pesawat","jalan-jalan","mobil","bus","perjalanan"],
 Perasaan:["menangis","takut","bahagia","sedih","senang","rindu"],Alam:["hujan","pelangi","langit","pantai","laut","bunga","gunung","sungai","bintang","bulan"],
 Fantasi:["terbang","ajaib","sihir","peri","naga","monster"],Rumah:["rumah","kamar","dapur","kos"],
 Cinta:["cinta","pacar","mantan","menikah","pernikahan","nikah","gebetan"]
};
export function themeList(d:Data,r:any){
 const words=new Set<string>((r.title+" "+r.story).toLowerCase().split(/[^\p{L}\d-]+/u));
 const custom=String(d["dreamtags:"+r.key.slice(6)]||"").split(/[,;#]/).map(s=>s.trim().toLowerCase()).filter(Boolean);
 const auto=Object.entries(topics).filter(([,keys])=>keys.some(k=>words.has(k))).map(([name])=>name.toLowerCase());
 return [...new Set([...custom,...auto])];
}
export function themesOf(d:Data,records:any[]){
 const counts=new Map<string,number>();
 records.forEach(r=>themeList(d,r).forEach(name=>counts.set(name,1+(counts.get(name)||0))));
 return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
