"use client";
import {CalendarHeart,Pin,PinOff,Camera,Plus,Eye,EyeOff,CalendarDays} from "lucide-react";
import {rows,Editor,fieldTitle,noteField,picture} from "./collection";
import {fmt} from "./model";
import {SafeImage} from "./privacy";
import {toMemory,linkedMemory} from "./memories";
import {distance,left} from "./rhythm";

const dateTime=(x:any)=>x.date+'T'+(x.time||'00:00');
const order=(today:string)=>(a:any,b:any)=>{
 const past=a.date<today;
 if(past!==(b.date<today))return past?1:-1;
 return dateTime(a).localeCompare(dateTime(b))*(past?-1:1);
};
function remaining(x:any,today:string,now:string){
 const days=distance(x.date,today);
 if(!x.time||days<0)return left(days);
 const minutes=(s:string)=>60*Number(s.slice(0,2))+Number(s.slice(3,5));
 let n=days*1440+minutes(x.time)-minutes(now);
 if(n<0)return 'Hari ini · sudah lewat';
 if(!n)return 'Sekarang!';
 if(n>=1440)return left(days);
 return [Math.floor(n/60)?Math.floor(n/60)+' jam':'',n%60?n%60+' menit':''].filter(Boolean).join(' ')+' lagi';
}
function label(x:any,sky:any){return fmt(x.date)+(x.time?' · '+x.time+' '+sky.zoneName:'')}
export function Nearest({d,today,sky,session,open}:any){
 if(d['home:noCount'])return null;
 const upcoming=rows(d,"count").filter(x=>!x.done&&x.date>=today&&(!x.time||x.date>today||x.time>=sky.now)).sort(order(today));
 const pinned=upcoming.find(x=>x.key===d["home:count"]);
 const item=pinned||upcoming[0];
 return <button className="rpNearest" onClick={()=>open("counts")}>
 {item?.photo?<SafeImage id={item.photo} session={session} alt=""/>:<i><CalendarHeart/></i>}
 <span className="rpGrow">{item?<><small>{pinned?<Pin/>:null}Momen penting · {label(item,sky)}</small><strong>{item.title}</strong></>:<><strong>Hitung mundur momen penting</strong><small>Tambahkan tanggal yang kamu tunggu.</small></>}</span>
 <span className="rpBadge">{item?<>{remaining(item,today,sky.now)}</>:<><Plus/>Tambah</>}</span></button>
}
export function Counts(p:any){
 const {d,today,sky,apply,put,go}=p;
 return <div className="rpCounts">
 <Editor {...p} group="count" title="Momen penting" addText="Tambah tanggal"
 fields={[fieldTitle,['date','Tanggal','date',true],['time','Jam (opsional) · '+sky.zoneName,'time'],noteField,picture]}
 init={{date:p.day}} sort={order(today)} search
 clean={(x:any)=>{if(d['home:count']===x.key)put('home:count',null)}}
 custom={(x:any)=><div className="rpWhen"><b>{remaining(x,today,sky.now)}</b> · {label(x,sky)}</div>}
 empty="Misalnya seminar proposal, ulang tahun, atau hari keberangkatanmu."
 action={(x:any)=>{
   const linked=linkedMemory(d,x.key),pin=d["home:count"]===x.key;
   return <>
   {!x.done&&x.date>=today&&(!x.time||x.date>today||x.time>=sky.now)&&<button className="link" onClick={()=>apply({"home:noCount":false,"home:count":pin?null:x.key})}>{pin?<PinOff/>:<Pin/>}{pin?"Lepas sematan":"Sematkan"}</button>}
   <button className="link" onClick={()=>go(1,x.date)}><CalendarDays/>Kalender</button>
   {(x.date<today||x.date===today&&(!x.time||x.time<=sky.now))&&<button className="link" onClick={()=>{if(!linked)apply(toMemory(d,x.key,x,today));go(16,linked?d[linked].date:x.date)}}><Camera/>{linked?"Lihat momen":"Jadikan momen"}</button>}
   </>
 }}>
 <small>Satu daftar dengan Study Hub dan kalender. Beranda menampilkan tanggal terdekat atau yang kamu sematkan, dihitung dari hari ini di {sky.zoneName}.</small>
 <button className="link" onClick={()=>put("home:noCount",!d["home:noCount"])}>{d["home:noCount"]?<><Eye/>Tampilkan di beranda</>:<><EyeOff/>Sembunyikan dari beranda</>}</button>
 </Editor></div>
}
