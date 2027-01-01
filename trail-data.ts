// Calendar keys are plain Indonesian civil dates, independent of the device time zone.
import {fmt,move,from,dayKey,monthMove} from './model';
export const scales=['Tahunan','Bulanan','Mingguan','Harian'];
export type View={unit:number,start:string,end:string,custom:boolean,anchor:string};
export type Period={start:string,end:string,id:string,label:string,long:string};
export const first='1900-01-01';
export const week=(d:string)=>move(d,-((from(d).getDay()+6)%7));
const mon=(d:string)=>d.slice(0,7)+'-01';
const yr=(d:string)=>d.slice(0,4)+'-01-01';
export const validDate=(x:string)=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x)&&x>=first&&x<='2200-12-31'&&dayKey(from(x))===x;
export const startOf=(u:number,date:string)=>[yr(date),mon(date),week(date),date][u];
export const shift=(u:number,date:string,n:number)=>u<2?monthMove(date,n*(u===0?12:1)):move(date,n*(u===2?7:1));
export function count(u:number,a:string,b:string){
 const months=(+b.slice(0,4)- +a.slice(0,4))*12+(+b.slice(5,7)- +a.slice(5,7));
 return 1+Math.round(u<2?months/(u===0?12:1):(Date.parse(b)-Date.parse(a))/(86400000*(u===2?7:1)))
}
export function range(unit:number,a:string,b:string,anchor:string=a,custom=true):View{
 return {unit,start:startOf(unit,a),end:startOf(unit,b),anchor,custom}
}
export function normal(unit:number,date:string):View{
 const a=date<first?first:date;
 if(unit===0){
  const five=shift(0,yr(a),-4);
  return range(0,five<first?first:five,a,a,false)
 }
 if(unit===1)return range(1,yr(a),a.slice(0,4)+'-12-01',a,false);
 if(unit===2)return range(2,mon(a),move(monthMove(a,1),-1),a,false);
 return range(3,week(a),move(week(a),6),a,false)
}
export function validView(v:View,today:string){
 if(!v||![0,1,2,3].includes(v.unit)||![v.start,v.end,v.anchor].every(validDate))return false;
 const dec=move(shift(0,yr(today),1),-1);
 const last=v.unit===3&&!v.custom?move(week(dec),6):dec;
 return v.start<=v.end&&v.start<=today&&v.end<=last&&startOf(v.unit,v.start)===v.start&&startOf(v.unit,v.end)===v.end
}
export function adjacent(v:View,n:number,today:string){
 const {unit:u,start:a,end:b}=v;
 let next:View;
 if(v.custom||u===0){
   const span=count(u,a,b);
   const start=n<0?shift(u,a,-span):shift(u,b,1),end=n<0?shift(u,a,-1):shift(u,b,span);
   if(start>today||end<first)return null;
   const lo=start<first?first:start,hi=end>today?today:end;
   next=range(u,lo,hi,lo,v.custom);
 }else{
   const p=shift(u-1,startOf(u-1,v.anchor),n);
   if(p>today||p<first)return null;
   next=normal(u,p)
 }
 return validView(next,today)?next:null
}
export const shortDate=(s:string)=>fmt(s,{day:'numeric',month:'short'});
export function datesLabel(a:string,b:string,showYear=true){
 const sameYear=a.slice(0,4)===b.slice(0,4),sameMonth=a.slice(0,7)===b.slice(0,7);
 if(a===b)return showYear?fmt(a):shortDate(a);
 return (sameMonth?String(+a.slice(8)):shortDate(a)+(showYear&&!sameYear?' '+a.slice(0,4):''))+(sameMonth?'–':' – ')+shortDate(b)+(showYear?' '+b.slice(0,4):'')
}
const monthName=(s:string)=>fmt(s,{month:'long',year:'numeric'});
export function caption(v:View){
 if(!v.custom&&v.unit===1)return v.anchor.slice(0,4);
 if(!v.custom&&v.unit===2)return monthName(v.anchor);
 const {start:a,end:b,unit:u}=v;
 const format=(s:string)=>u===0?s.slice(0,4):monthName(s);
 if(u===2||u===3)return datesLabel(a,u===2?move(b,6):b);
 return format(a)+(a!==b?' – '+format(b):'')
}
export function period(u:number,a:string):Period{
 const b=move(shift(u,a,1),-1);
 const long=[a.slice(0,4),monthName(a),datesLabel(a,b),fmt(a,{weekday:'long',day:'numeric',month:'long',year:'numeric'})][u];
 return {id:'trail:'+u+':'+a,start:a,end:b,long,label:[long,fmt(a,{month:'long'}),datesLabel(a,b,false),fmt(a,{weekday:'short',day:'numeric',month:'short'})][u]}
}
export function pathPage(v:View,page:number,size=12){
 const total=count(v.unit,v.start,v.end),pages=Math.ceil(total/size);
 const index=Math.max(0,Math.min(page,pages-1)),offset=index*size;
 return {total,pages,index,points:Array.from({length:Math.min(size,total-offset)},(_,i)=>period(v.unit,shift(v.unit,v.start,offset+i)))}
}
export function belongs(x:any,u:number,p:Period){
 if(typeof x.date!=='string')return false;
 if(u===0||u===1)return x.date.startsWith(p.start.slice(0,u===0?4:7));
 if(u===2&&x.weekOf)return x.weekOf===p.start;
 return x.date.length===10&&x.date>=p.start&&x.date<=p.end
}
export function highlight(items:any[],pin:any){
 if(pin?.hidden)return null;
 const fixed=pin?.key&&items.find(x=>x.key===pin.key);
 return fixed||items.find(x=>x.favorite)||items[0]||null
}
export function createEntry(u:number,p:Period,today:string,exact:string,title:string,note:string,id:string,added:number){
 if(!title.trim())throw Error('Tulis judul kenanganmu dulu.');
 if(p.start>today||exact&&(!validDate(exact)||exact<p.start||exact>p.end||exact>today))throw Error('Pilih tanggal di dalam periode ini, paling lambat hari ini.');
 // Keep a partial date when only the month, year or week is known.
 const thursday=move(p.start,3);
 const monthOfWeek=(thursday>today?today:thursday).slice(0,7);
 const d=u===3?p.start:exact||[p.start.slice(0,4),p.start.slice(0,7),monthOfWeek][u];
 const key=d.length===10?'moment:'+d+':'+id:'life:'+id;
 const value={title:title.trim(),note:note.trim(),date:d,added,...(u===2&&!exact?{weekOf:p.start}:{})};
 return {[key]:value,[p.id]:{key}}
}
