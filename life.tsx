"use client";
import {JourneyMap,describe} from './trail';
import {useState} from 'react';
import {Heart,Shuffle,MapPin,Images,Camera,BookHeart} from 'lucide-react';
import land from './coast.json';
import {fmt,matching,uid,dayKey,from} from "./model";
import {rows,Editor,Segments,Panel,fieldTitle,picture,noteField,urlField} from "./collection";
import {SafeImage} from "./privacy";
import {pad} from "./rhythm";
export const when=(s:string)=>s.length===4?s:s.length===7?fmt(s+'-01',{month:"long",year:"numeric"}):fmt(s);
const chapter=['Masa kecil','SD','SMP','SMA','S1','S2','Karier','Keluarga','Perjalanan','Lainnya'];
function mapPoint(x:any){return Number.isFinite(x.lon)&&Number.isFinite(x.lat)}
function World({items,pin}:any){
 const points=items.filter(mapPoint),[region,set]=useState(1);
 return <section className="card stack"><div className="line wrap"><h2><MapPin/> Peta kenangan</h2><Segments options={['Dunia','Indonesia']} selected={region} set={set}/></div>
 <svg className="worldB" role="img" aria-label="Peta koordinat kenangan" viewBox={region?'272 78 52 26':'0 0 360 180'}><path d={land} fill="var(--accent)" opacity=".45" fillRule="evenodd"/>
 {points.map((x:any)=><circle key={x.key} cx={x.lon+180} cy={90-x.lat} r={region?.55:3} fill="var(--deep)" stroke="white" strokeWidth={region?.14:.7} style={{cursor:'pointer'}} onClick={()=>pin(x)}><title>{x.title}</title></circle>)}</svg>
 <small>Natural Earth · Tambahkan lintang dan bujur untuk memasang pin. Hanya nama tempat yang ditampilkan bila koordinat kosong.</small>
 {items.filter((x:any)=>x.place||mapPoint(x)).map((x:any)=><button className="bEvent" key={x.key} onClick={()=>pin(x)}>{x.place||x.title}<small>{describe(x)}</small></button>)}</section>
}
export function Timeline(p:any){
 const {d,put,today,day,go,apply,session,short}=p,[tab,set]=useState(0),[y,year]=useState(''),[part,choose]=useState(''),[q,find]=useState(''),[active,pin]=useState<any>(null);
 const all=[...rows(d,'moment'),...rows(d,'memory'),...rows(d,'life')].filter(x=>x.date&&x.date<=today).sort((a,b)=>b.date.localeCompare(a.date)||b.added-a.added);
 const years=[...new Set(all.map(x=>x.date.slice(0,4)))],chapters=[...new Set([...chapter,...all.map(x=>x.chapter).filter(Boolean)])];
 const list=all.filter(x=>x.date.startsWith(y)&&(!part||part===x.chapter)&&[x.title,x.note,x.people,x.place].join(' ').toLowerCase().includes(q.toLowerCase())&&(!tab||tab===1&&x.favorite||tab===2&&x.first||tab===3&&x.people||tab===4||tab===5&&x.photo||tab===6&&x.date.length===10&&x.date.slice(5)===today.slice(5)&&x.date<today));
 const recall=all.filter(x=>x.date.length===10&&x.date.slice(5)===today.slice(5)&&x.date<today);
 function dateOf(x:any){return String(x.yr)+(x.mo?'-'+pad(+x.mo)+(x.dy?'-'+pad(+x.dy):''):'')}
 function validate(x:any){
  const date=dateOf(x);if((!x.mo&&x.dy)||date>today||date.length===10&&dayKey(from(date))!==date)throw Error('Cek tanggal atau kosongkan hari dan bulan yang terlupa.');
  if(Number.isFinite(x.lon)!==Number.isFinite(x.lat))throw Error('Isi kedua koordinat atau kosongkan keduanya.')
  if(x.origin&&date.length!==10)throw Error('Momen dari agenda memerlukan tanggal lengkap.');
 }
 function keep(x:any,old:string){
  const date=dateOf(x),id=old?.split(':').at(-1)||uid();
  const target=date.length===10?(old?.startsWith('memory:')?old:'moment:'+date+':'+id):'life:'+id;
  if(x.weekOf&&x.date!==date)delete x.weekOf;
  const links=old&&old!==target?Object.fromEntries(matching(d,'trail:').filter(k=>d[k]?.key===old).map(k=>[k,{key:target}])):{};
  apply({[target]:{...x,date},...old&&old!==target?{[old]:null}:{},...links});
 }
 const fill=(x:any)=>({...x,yr:x.date.slice(0,4),mo:+x.date.slice(5,7)||'',dy:+x.date.slice(8)||''});
 const card=active&&<Panel title={active.title} close={()=>pin(null)}><div className="stack">{active.photo&&<div className="fullPhoto"><SafeImage session={session} id={active.photo} alt={active.title}/></div>}<b>{describe(active)}</b>
 <small>{[active.chapter,active.place,active.people].filter(Boolean).join(" · ")}</small><p className="storyCopy">{active.note}</p>
 {active.date.length===10&&<button className="link" onClick={()=>go(active.key.startsWith("memory:")?18:16,active.date)}>Lihat hari itu</button>}
 {all.length>1&&<button className="btn light" onClick={()=>{const others=all.filter(x=>x.key!==active.key);pin(others[Math.floor(Math.random()*others.length)])}}>Acak lagi</button>}</div></Panel>;
 if(short)return <section className="card stack"><h2>Kenangan hari ini</h2>{recall.length?<button className="link" onClick={()=>pin(recall[0])}>{when(recall[0].date)} · {recall[0].title}</button>:<small>Belum ada kenangan pada tanggal ini di tahun sebelumnya.</small>}<button className="link" onClick={()=>go(28)}>Buka Life Timeline</button>{card}</section>;
 return <>
 <JourneyMap {...p} all={all}/>
 <section className="card stack"><div className="line wrap"><h2><BookHeart/> {all.length} kenangan</h2>
 <button className="btn light" disabled={!all.length} onClick={()=>pin(all[Math.floor(Math.random()*all.length)])}><Shuffle/>Kenangan acak</button></div>
 <Segments options={['Semua','Favorit','Pertama kali','Orang tersayang','Peta lokasi','Tahun dalam foto','Hari ini dulu']} selected={tab} set={(i:number)=>{set(i);year(i===5?today.slice(0,4):'');choose('');find('')}}/>
 <div className="fields"><label>Tahun<select value={y} onChange={e=>year(e.target.value)}><option value="">Semua tahun</option>{[...new Set([today.slice(0,4),...years])].map(yr=><option key={yr}>{yr}</option>)}</select></label>
 <label>Bab kehidupan<select value={part} onChange={e=>choose(e.target.value)}><option value="">Semua bab</option>{chapters.map(c=><option key={c}>{c}</option>)}</select></label></div>
 <input type="search" value={q} onChange={e=>find(e.target.value)} aria-label="Cari kenangan" placeholder="Cari cerita, tempat, atau nama orang…"/></section>
 {tab===4&&<World items={list} pin={pin}/>}
 <Editor {...p} gallery={tab===5} title="Life Timeline" existing={list.map(fill)} addText="Kenangan"
 init={{yr:(y||day.slice(0,4)),chapter:part,first:tab===2,favorite:tab===1}}
 fields={[fieldTitle,['yr','Tahun','number',true,1900,+today.slice(0,4)],['mo','Bulan (1–12), boleh kosong','number',false,1,12],['dy','Tanggal (1–31), boleh kosong','number',false,1,31],['chapter','Bab kehidupan, misalnya SMA atau S2'],['people','Orang tersayang'],['place','Nama tempat'],['favorite','Kenangan favorit','check'],['first','Pengalaman pertama','check'],['note','Cerita','area'],picture,['lat','Lintang opsional (selatan negatif)','number',false,-90,90,'any'],['lon','Bujur opsional (barat negatif)','number',false,-180,180,'any']]}
 validate={validate} keep={keep}
 custom={(x:any)=><><b className="bWhen">{describe(x)}</b> <small>{[x.chapter,x.people,x.place,x.first?'Pertama kali':''].filter(Boolean).join(' · ')}</small></>}
 action={(x:any,u:any)=><><button className="link" onClick={()=>u({favorite:!x.favorite})}><Heart fill={x.favorite?'currentColor':'none'}/>{x.favorite?'Favorit':'Sukai'}</button><button className="link" onClick={()=>pin(x)}>Baca</button>
 {x.date.length===10&&<button className="link" onClick={()=>go(x.key.startsWith('memory:')?18:16,x.date)}>{x.key.startsWith('memory:')?'Album':'Kalender'}</button>}</>}>
 <small>Tulis cukup tahunnya jika lupa tanggal. Momen bertanggal lengkap terhubung ke Kalender Momen. Foto dari Memory Lane juga ada di sini.</small></Editor>{card}
 </>
}
export function Desk(p:any){
 const {d,today,go}=p,[tab,set]=useState(0);
 return <><Segments options={['Catatan tempel','Pintasan','Keputusan besar','Tujuan hidup','Mood board']} selected={tab} set={set}/>
 {tab===0&&<Editor {...p} gallery search group="sticky" title="Catatan tempel" fields={[fieldTitle,noteField,['color','Warna',['Merah muda','Ungu','Biru','Kuning','Hijau']]]} custom={(x:any)=><div style={{height:7,borderRadius:10,background:['#e79ab4','#c2aae7','#92c3ee','#e8c865','#8eb796'][['Merah muda','Ungu','Biru','Kuning','Hijau'].indexOf(x.color)]}}/>}/>}
 {tab===1&&<Editor {...p} group="quick" title="Pintasan" fields={[fieldTitle,['url','Tautan','url',true]]}/>}
 {tab===2&&<Editor {...p} group="choice" title="Keputusan besar" fields={[fieldTitle,['pros','Hal yang mendukung','area'],['cons','Hal yang perlu dipertimbangkan','area'],['note','Keputusanku','area'],['date','Tinjau lagi','date']]} custom={(x:any)=><p>＋ {x.pros}<br/>− {x.cons}<br/>{x.date&&fmt(x.date)}</p>}/>}
 {tab===3&&<Editor {...p} group="lifegoal" title="Tujuan hidup" fields={[fieldTitle,['group','Bidang kehidupan'],['date','Target','date'],noteField,picture]} custom={(x:any)=><small>{x.group} {x.date&&fmt(x.date)}</small>} action={(x:any,u:any)=><button className="link" onClick={()=>u({done:!x.done})}>{x.done?'Buka kembali':'Tercapai'}</button>}/>}
 {tab===4&&<Editor {...p} group="board" gallery title="Mood board" fields={[fieldTitle,picture,urlField,noteField]} action={(x:any)=><button className="link" onClick={()=>p.put('home:board',d['home:board']===x.key?null:x.key)}>{d['home:board']===x.key?'Lepas dari beranda':'Sematkan di beranda'}</button>}/>}
 </>
}

