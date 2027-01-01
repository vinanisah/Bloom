"use client";
import {useEffect,useState,useRef,useMemo} from 'react';
import {Telescope,Moon,Star} from 'lucide-react';
import raw from './rasi.json';
import {MoonPhase,SearchMoonQuarter,NextMoonQuarter,SearchGlobalSolarEclipse,SearchLunarEclipse,Seasons} from './astronomy.js';
import {fmt,dayKey} from './model';
import {paint} from './paint.js';
export const atlas=raw as Record<string,{name:string,lines:number[][],stars:any[][]}>;
export const names=Object.keys(atlas).sort((a,b)=>atlas[a].name.localeCompare(atlas[b].name));
const list=['Bulan baru','Sabit awal','Perbani awal','Cembung awal','Purnama','Cembung akhir','Perbani akhir','Sabit akhir'];
const rad=Math.PI/180;
export function projection(id:string){
 const r=atlas[id]||atlas.Ori;
 const vectors=r.stars.map(([a,b])=>[Math.cos(a*rad)*Math.cos(b*rad),Math.sin(a*rad)*Math.cos(b*rad),Math.sin(b*rad)]);
 const avg=[0,1,2].map(i=>vectors.reduce((s,v)=>s+v[i],0));
 const lon=Math.atan2(avg[1],avg[0]),lat=Math.atan2(avg[2],Math.hypot(avg[0],avg[1]));
 // Equatorial azimuthal equidistant projection, north up, east left.
 const pts=vectors.map(([x,y,z])=>{
   const u=x*Math.cos(lon)+y*Math.sin(lon),v=x*Math.sin(lon)-y*Math.cos(lon);
   const n=u*Math.sin(lat)-z*Math.cos(lat),h=Math.hypot(n,v);
   const k=h<1e-9?1:Math.atan2(h,u*Math.cos(lat)+z*Math.sin(lat))/h;
   return [v*k,n*k]
 });
 const bounds=[0,1].map(i=>{const a=pts.map(t=>t[i]);return [Math.min(...a),Math.max(...a)]});
 const span=Math.max(...bounds.map(([a,b])=>b-a));
 return {...r,pts:pts.map(x=>x.map((v,i)=>(v-(bounds[i][0]+bounds[i][1])*.5)/span))};
}
export function phaseFor(day:string,zone=7){
 const angle=MoonPhase(new Date(Date.parse(day+"T12:00:00Z")-zone*36e5));
 return {angle,name:list[Math.round(angle/45)%8],percent:Math.round((1-Math.cos(angle*rad))*50)};
}
export function phenomena(year:number,zone=7){
 let out:any[]=[];
 function add(dt:any,title:string){const iso=new Date(dt.date.getTime()+zone*36e5).toISOString();if(+iso.slice(0,4)===year)out.push({date:iso.slice(0,10),time:iso.slice(11,16),title})}
 const start=new Date(Date.UTC(year,0,1)-zone*36e5);
 for(let q=SearchMoonQuarter(start),i=0;i<53;i++,q=NextMoonQuarter(q))add(q.time,list[q.quarter*2]);
 const seasons=Seasons(year);
 add(seasons.mar_equinox,'Ekuinoks Maret');add(seasons.jun_solstice,'Solstis Juni');add(seasons.sep_equinox,'Ekuinoks September');add(seasons.dec_solstice,'Solstis Desember');
 for(const event of [SearchGlobalSolarEclipse,SearchLunarEclipse]){
  let cursor=start;
  for(let i=0;i<6;i++){const e=event(cursor);if(e.peak.date.getTime()>Date.UTC(year+1,0,2))break;
   add(e.peak,'Puncak gerhana '+(event===SearchLunarEclipse?'Bulan':'Matahari')+' · global');
   cursor=new Date(e.peak.date.getTime()+864e6)}
 }
 return out.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time))
}
export const worlds=["Lembah Kelinci","Observatorium","Jelajah Antariksa","Taman Sakura","Rumah Hangat","Tepi Laut","Gunung Salju","Pranata Mangsa"];
export const lightNames=["Fajar","Pagi","Siang","Sore","Senja","Malam"];
export const gifts=["Merkurius","Venus","Bumi","Mars","Jupiter","Saturnus","Uranus","Neptunus"];
const moons=['#c2b8ae','#f8c376','#6ebcc4','#d98668','#d7a980','#edcb92','#8edbd5','#7d9ce9'];
export function Panorama({phase,world,stars,pct,sign,season,astroBunny}:any){
 const cv=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const el=cv.current;if(!el||typeof ResizeObserver==='undefined')return;
  const draw=()=>paint(el,phase,world,projection(sign),stars,pct,season,astroBunny);
  draw();const ro=new ResizeObserver(draw);ro.observe(el);return ()=>ro.disconnect()
 },[phase,world,stars,pct,sign,season,astroBunny]);
 return <canvas className="panorama" ref={cv} role="img" aria-label={worlds[world]+' · '+lightNames[phase]+' · '+(atlas[sign]?.name||'Orion')+' · '+stars+' bintang progres'}/>
}
export function SignPicker({d,put}:any){
 return <label>Rasi pilihan<select value={d['sky:sign']||'Ori'} onChange={e=>put('sky:sign',e.target.value)}>{names.map(i=><option key={i} value={i}>{atlas[i].name}{i==='Ori'?' · Waluku':''}</option>)}</select></label>
}
export function Observatory({d,day,put,go,today}:any){
 const id=d['sky:sign']||'Ori',chart=projection(id),[sel,set]=useState(0),[lines,show]=useState(true),[month,all]=useState(false);
 const zone=+d['sky:zone']||7,year=+day.slice(0,4),f=phaseFor(day,zone),events=useMemo(()=>phenomena(year,zone),[year,zone]);
 const index=chart.stars[sel]?sel:0,s=chart.stars[index],pt=(i:number)=>chart.pts[i].map(v=>150+v*246);
 const completed=Object.entries(d).filter(([k,v]:any)=>(k.startsWith('task:')||k.startsWith('thesis:'))&&v?.done&&!v.archived&&v.date<=today&&v.date?.startsWith(day.slice(0,7))).length;
 return <>
 <section className="card grid obs"><div className="atlas">
 <div className="line"><b>{chart.name}</b><span>J2000 · {chart.stars.length} bintang</span></div>
 <svg viewBox="0 0 300 300" role="img" aria-label={'Pola '+chart.name+', utara atas dan timur kiri'}>
 {lines&&chart.lines.map((l,i)=><polyline key={i} points={l.map(j=>pt(j).join(',')).join(' ')} fill="none" stroke="#b6c7fa" strokeWidth="1" opacity=".84"/>)}
 {chart.pts.map((_,i)=>{const [x,y]=pt(i);return <g key={i} onClick={()=>set(i)} style={{cursor:"pointer"}}><circle cx={x} cy={y} r={Math.max(1.4,4.1-chart.stars[i][3]*.52)} fill={i===index?"#ffe08d":"#fff"}/><circle cx={x} cy={y} r="7" fill="transparent" stroke={i===index?"#ffdf99":"none"}/></g>})}
 </svg>
 <small>Utara di atas · Timur di kiri</small></div>
 <div className="stack"><h2><Telescope/> Atlas 88 rasi</h2><SignPicker d={d} put={(k:string,v:any)=>{set(0);put(k,v)}}/>
 <label className="toggleCheck"><input type="checkbox" checked={lines} onChange={()=>show(!lines)}/>Hubungkan bintang</label>
 <label>Bintang<select value={index} onChange={e=>set(+e.target.value)}>{chart.stars.map((v,i)=><option key={i} value={i}>{v[4]||'HIP '+v[2]} · {v[3]} mag</option>)}</select></label>
 <p>HIP {s[2]} · Asensio rekta {((s[0]+360)%360).toFixed(4)}° · Deklinasi {s[1]}°</p>
 {id==='Ori'&&<p>Temukan Mintaka, Alnilam, dan Alnitak di Sabuk Orion atau Lintang Waluku.</p>}
 <small>Atlas pola, bukan simulasi arah pandang dari lokasimu. Koordinat J2000 dan magnitudo XHIP, garis versi <a href="https://github.com/ofrohn/d3-celestial" target="_blank" rel="noreferrer">D3-Celestial</a>. Proyeksi azimutal. Garis panduan bisa berbeda antar-atlas.</small>
 <button className="btn" onClick={()=>{put('sky:world',1);go(0)}}>Pasang di observatorium</button></div></section>
 <div className="grid"><section className="card stack"><h2><Moon/> {f.name}</h2>
 <div className="lunar"><svg width="82" height="82" viewBox="-42 -42 84 84" aria-label={f.name}><circle r="40" fill="#302943"/><path fill="#ffe4ae" d={'M0 -40 A40 40 0 0 '+(f.angle<180?1:0)+' 0 40 A'+Math.abs(40*Math.cos(f.angle*rad))+' 40 0 0 '+((f.angle<90||f.angle>=180&&f.angle<270)?0:1)+' 0 -40'}/></svg><div><b>{f.percent}% tersinari</b><p>{fmt(day)} · 12.00</p></div></div>
 <h2>Planet bulan ini</h2><p>{completed} agenda selesai · Setiap 3 agenda membuka satu planet.</p>
 <div className="planets">{gifts.map((g,i)=><div key={i} style={{opacity:completed>=(i+1)*3?1:.55}}><i style={{background:completed>=(i+1)*3?moons[i]:'#aaa'}}/>{g}<small>{completed>=(i+1)*3?'Terkumpul':(i+1)*3+' agenda'}</small></div>)}</div></section>
 <section className="card stack"><div className="line wrap"><h2>Kalender langit</h2><button className="link" onClick={()=>all(!month)}>{month?'Bulan ini':'Setahun'}</button></div>
 <small>UTC+{zone} · Perhitungan <a href="https://github.com/cosinekitty/astronomy" target="_blank" rel="noreferrer">Astronomy Engine</a>. Gerhana global belum tentu terlihat dari kotamu.</small>
 <div className="bScroll">{events.filter(x=>month||x.date.startsWith(day.slice(0,7))).map(x=><button className="bEvent" key={x.date+x.title} onClick={()=>{put("sky:events",true);go(1,x.date)}}><Star/>{x.title}<small>{fmt(x.date,{day:'numeric',month:'short'})} · {x.time}</small></button>)}</div></section></div></>
}

