import {move,monthMove,fmt,prayers,moods,extras,habits,types,rupiah} from './model';
import {validDate} from './trail-data';
import type {Data} from './store';

export const topics=['Agenda & target','Kenangan & momen','Jurnal & refleksi','Ibadah harian','Utang & qada','Kebiasaan','Studi & proyek','Keuangan & belanja','Kesehatan & haid','Jurnal mimpi'];
export const lastTopic=topics.length-1;
export type Row={start:string,end:string,period:string,topic:number,kind:string,title:string,note:string,state:string,rp?:number};
export type Report={from:string,until:string,rows:Row[]};
export function monthEnd(date:string){return move(monthMove(date.slice(0,7)+'-01',1),-1)}
const clean=(s:any)=>String(s??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/\r\n?/g,'\n').trim();
const join=(...parts:any[])=>parts.map(clean).filter(Boolean).join(' · ');
const pad=(n:number)=>String(n).padStart(2,'0');
const months=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
export const shortDate=(day:string)=>Number(day.slice(8))+' '+months[Number(day.slice(5,7))-1]+' '+day.slice(0,4);
export const rangeName=(from:string,until:string)=>from===until?shortDate(from):shortDate(from)+' – '+shortDate(until);
export const summary=(r:Row)=>join(r.state,r.rp!=null?rupiah(r.rp):'');
export function rowsFor(d:Data,from:string,until:string,today:string,withDreams=false){
 const rows:Row[]=[];
 if(!validDate(from)||!validDate(until)||until<from)return rows;
 // Only calendar records are eligible. Never serialize settings, unsealed letters or credentials.
 function add(key:string,topic:number,kind:string,title:string,note='',state='',rp?:number,end?:string){
  if(!key||typeof key!=='string')return;
  const start=key.length===4?key+'-01-01':key.length===7?key+'-01':key;
  if(start<from||start>until||!validDate(start))return;
  const stop=end||(key.length===4?key+'-12-31':key.length===7?monthEnd(start):start);
  if(stop>until||start>stop||!validDate(stop))return;
  const period=key.length===4?key:key.length===7?months[+key.slice(5)-1]+' '+key.slice(0,4):rangeName(start,stop);
  rows.push({start,end:stop,period,topic,kind,title:clean(title)||kind,note:clean(note),state:clean(state),...Number.isFinite(rp)?{rp}:{}});
 }
 const pins=new Map<string,string[]>();
 for(const [k,x] of Object.entries(d))if(k.startsWith('trail:')&&x?.key){
  const name=['tahun','bulan','minggu','hari'][+k.split(':')[1]];
  if(name)pins.set(x.key,[...(pins.get(x.key)||[]),name])
 }
 for(const [k,x] of Object.entries(d)){
  if(x==null||x===false||x==='')continue;
  const [kind,date,index]=k.split(':'),day=x.date||date,complete=x.done?'Selesai':'Belum selesai';
  const priority=x.priority?'Prioritas':'';
  switch(kind){
   case 'task':add(day,0,'Agenda',x.title,x.note,join(x.time,['Pribadi','Belajar','Kerja','Spesial','Ibadah','Astronomi','Ulang tahun'][x.category],complete));break;
   case 'focus':add(date,0,'Prioritas',x);break;
   case 'lifegoal':case 'goal':add(day,0,kind==='lifegoal'?'Tujuan hidup':'Target',x.title,x.note,join(x.group,complete));break;
   case 'post':add(day,0,'Konten',x.title,x.note,x.state);break;
   case 'show':add(day,1,x.type||'Buku & tontonan',x.title,x.note,join(x.state,x.rating?x.rating+'/10':''));break;
   case 'moment':case 'memory':case 'win':case 'life':{
    const pin=pins.get(k);
    add(x.weekOf||day,1,({moment:'Momen',memory:'Memory Lane',win:'Pencapaian',life:'Life Timeline'} as Record<string,string>)[kind],x.title,x.note,
     join(x.time,x.place,x.people,x.chapter,x.favorite?'Favorit':'',x.first?'Pertama kali':'',pin?'Pilihan '+pin.join(', '):''),undefined,x.weekOf?move(x.weekOf,6):undefined);break
   }
   case 'word':add(date,2,'Kata tahunan',x);break;
   case 'journal':case 'thanks':case 'reflect':{
    const title=kind==='journal'?'Jurnal harian':kind==='thanks'?'Jurnal syukur':['Yang membuatku bangga','Yang ingin kuperbaiki','Niat bulan depan'][+index];
    if(clean(x))add(date,2,kind==='reflect'?'Refleksi':'Jurnal',title,x);break
   }
   case 'mood':if(moods[+x])add(date,2,'Suasana hati',moods[+x]);break;
   case 'dream':if(withDreams&&clean(x))add(date,lastTopic,'Mimpi',d['dreamname:'+k.slice(6)]||'Mimpi',x,d['dreamtags:'+k.slice(6)]);break;
   case 'salat':if(prayers[+index]&&!d['rest:'+date])add(date,3,'Salat',prayers[+index],'','Sudah');break;
   case 'rest':add(date,3,'Ibadah','Jeda salat');break;
   case 'worship':add(date,3,'Ibadah','Catatan ibadah',x);break;
   case 'extra':case 'habit':{
    if(kind==='extra'&&index==='6'&&d['fasting:'+date])break;
    const name=d['def:'+kind+':'+index]?.name||(kind==='extra'?extras:habits)[+index];
    add(date,kind==='extra'?3:5,kind==='extra'?'Ibadah':'Kebiasaan',name||'Pelacak lama','','Selesai');break
   }
   case 'fasting':add(date,x==='Qada'?4:3,'Puasa',x,d['fastnote:'+date]);break;
   case 'fastnote':if(!d['fasting:'+date])add(date,3,'Puasa','Catatan puasa',x);break;
   case 'fastplan':if(x.from)add(x.from,4,'Puasa','Target qada Ramadan','',x.total+' hari');break;
   case 'qada':case 'owed':add(x.day,4,kind==='owed'?'Utang salat':'Qada salat',prayers[x.i],x.note,join(priority,Math.abs(x.qty)+' kali'));break;
   case 'debt':if(Array.isArray(x))for(const item of x)add(item.day,4,item.qty>0?'Utang':'Qada',types[+date],item.note,Math.abs(item.qty)+(+date===5?' hari':' kali'));break;
   case 'thesis':if(!x.archived)add(x.date,6,'Langkah proyek',x.title,x.note,join(x.time,d['project:'+(x.project||'petasa')]?.title,complete));break;
   case 'project':add(x.date,6,'Proyek',x.title,x.note);break;
   case 'count':add(x.date,0,'Momen penting',x.title,x.note,x.time);break;
   case 'guidance':add(index||date,6,'Bimbingan',index?d['project:'+date]?.title:'Catatan bimbingan',x);break;
   case 'session':add(x.date,6,'Sesi fokus',x.title,'',Math.floor(x.seconds/60)+' menit '+pad(x.seconds%60)+' detik');break;
   case 'mistake':case 'exam':add(x.date,6,kind==='exam'?'Latihan':'Buku kesalahan',x.title,x.note,kind==='exam'?join(x.subject,x.score+'/'+x.max):'Ulasan '+(x.review||0)+'/4');break;
   case 'study':add(date,6,'Belajar',date.length===7?'Refleksi bulanan':'Refleksi mingguan',x,'',undefined,date.length===10?move(date,6):undefined);break;
   case 'cash':add(x.date,7,x.sign===-1?'Pengeluaran':'Pemasukan',x.title,x.note,x.category,x.sign*x.amount);break;
   case 'deposit':add(x.date,7,'Setoran',d[x.jar]?.title||'Celengan',x.note,'',x.amount);break;
   case 'budget':case 'shopping':add(date,7,'Anggaran',kind==='budget'?'Batas pengeluaran':'Belanja','','',+x);break;
   case 'jar':case 'wish':case 'shop':add(x.date||x.paid,7,kind==='jar'?'Target tabungan':kind==='wish'?'Wishlist':'Belanja',x.title,x.note,join(x.need,x.done?'Terbeli':'',x.qty?x.qty+' barang':''),kind==='jar'?x.goal:x.price*(x.qty||1));break;
   case 'water':if(+x>0)add(date,8,'Kesehatan','Air minum','',x+' gelas');break;
   case 'health':add(date,8,'Kesehatan',+index?'Aktivitas':'Tidur','',x+(+index?' menit':' jam'));break;
   case 'body':add(date,8,'Kesehatan','Catatan tubuh',x);break;
   case 'cycle':if(date==='periods'&&Array.isArray(x))for(const p of x){
    const a=p.start<from?from:p.start,b=(p.end||today)>until?until:p.end||today;
    if(a<=b)add(a,8,'Siklus','Haid',p.note,(!p.end||a!==p.start||b!==p.end)?'Dalam rentang':'',undefined,b)
   }break;
  }
 }
 return rows.sort((a,b)=>a.start.localeCompare(b.start)||a.topic-b.topic||a.kind.localeCompare(b.kind,'id')||a.state.localeCompare(b.state,'id'))
}
export function fileName(report:Report,ext:string){return 'Bloom-'+report.from+'_'+report.until+'.'+ext}

