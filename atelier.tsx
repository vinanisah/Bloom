"use client";
import {useState,type CSSProperties,type PointerEvent} from 'react';
import {Check,Sun,MoonStar,Palette} from 'lucide-react';

const options=['Polos','Sakura','Pita','Bintang','Hati','Aster','Kupu-kupu','Bulan','Ceri','Daun','Salju','Planet'];
const swatches=['#EE619D','#D8485B','#D76830','#F1AE20','#82973D','#2DA77A','#149FA8','#2481C5','#5267D8','#8844CD','#C138AD','#93634F'];
const valid=(s:any)=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
const rgb=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
const hex=(arr:number[])=>'#'+arr.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('').toUpperCase();
function hsv(c:string){
 const [r,g,b]=rgb(c),max=Math.max(r,g,b),min=Math.min(r,g,b),v=max/255,d=max-min;
 const h=!d?0:60*(max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d);
 return {h:(h+360)%360,s:max?d/max:0,v}
}
function paint({h,s,v}:{h:number,s:number,v:number}){
 return hex([5,3,1].map(n=>{const k=(n+h/60)%6;return v*(1-s*Math.max(0,Math.min(k,4-k,1)))*255}))
}
function blend(a:string,b:string,w:number){
 const y=rgb(b);return hex(rgb(a).map((n,i)=>n*(1-w)+y[i]*w))
}
function tone(a:string){
 const c=rgb(a).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return c[0]*.2126+c[1]*.7152+c[2]*.0722
}
export function customStyle(raw:any,night:boolean){
 if(!valid(raw))return undefined;
 let accent=raw;
 for(let i=0;i<20&&tone(accent)>.18;i++)accent=blend(accent,'#000000',.07);
 const ink=blend(accent,'#171623',.67);
 return {
  '--tint':(hsv(raw).h-337)+'deg','--accent':accent,'--bloom-original':raw,
  ...(night?{'--night':blend(accent,'#1D1832',.51),'--deep':blend(raw,'#ffffff',.7)}:{
  '--ink':ink,'--deep':blend(accent,ink,.29),'--muted':blend(ink,'#FFFFFF',.27),
  '--soft':blend(accent,'#FFFFFF',.895),'--nav':blend(raw,'#FFFFFF',.90),'--line':blend(accent,'#FFFFFF',.785),
  '--paper':blend(accent,'#FFFFFF',.963),'--glass':blend(accent,'#FFFFFF',.944)+'da'})
 } as CSSProperties & Record<`--${string}`,string>
}

function motif(i:number){
 const petals=(n:number,path:string)=>Array.from({length:n},(_,k)=><path transform={'rotate('+(k*360/n)+' 20 20)'} key={k} d={path}/>);
 return [<path d="M9 31L31 9" stroke="currentColor" strokeWidth="2"/>,
 <>{petals(5,'M20 22Q7 12 16 3L20 6L24 3Q33 12 20 22')}<circle cx="20" cy="20" r="4" fill="#ffdb97"/></>,
 <><path d="M20 18Q-1 -3 3 21Q6 28 19 21L7 33L14 32L16 37L20 23L24 37L26 32L33 33L21 21Q34 28 37 21Q41 -3 20 18Z"/><circle cx="20" cy="19" r="4.5" stroke="white" strokeWidth="1.5"/></>,
 <path d="M18 4Q20 18 33 21Q20 23 18 37Q16 23 3 21Q16 19 18 4M32 2L34 8L39 10L34 12L32 18L30 12L25 10L30 8Z"/>,
 <path d="M20 35C3 24 1 17 5 10Q12 1 20 12Q28 1 35 10C39 17 37 24 20 35"/>,
 <>{petals(9,'M20 21C5 0 35 0 20 21')}<circle cx="20" cy="20" r="6" fill="#ffca63"/></>,
 <><path d="M20 21C-1 -10 -1 17 10 23C1 33 15 41 20 24C25 41 39 33 30 23C41 17 41 -10 20 21Z"/><path fill="none" stroke="currentColor" strokeWidth="1.4" d="M16 9L20 18L24 9M20 18V29"/></>,
 <path d="M25 3A17 17 0 1 0 37 25A15 15 0 0 1 25 3M30 5L32 11L38 13L32 15L30 21L28 15L22 13L28 11Z"/>,
 <><path fill="none" stroke="currentColor" strokeWidth="2" d="M10 25Q12 11 25 5L29 24"/><path d="M25 5Q11 0 10 10Q18 10 25 5"/><circle cx="11" cy="26" r="8"/><circle cx="29" cy="28" r="8"/></>,
 <path d="M6 35Q5 7 36 5Q39 34 12 32L29 13Z"/>,
 <g fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round">{petals(6,'M20 20V3M14 6L20 12L26 6')}</g>,
 <g transform="rotate(-24 20 20)"><circle cx="20" cy="20" r="12"/><ellipse cx="20" cy="20" rx="19" ry="5" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M8 24Q20 27 32 24" stroke="#ffffff" fill="none" strokeWidth="1.5"/></g>
 ][i]
}
function Mark({n}:{n:number}){return <svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">{motif(n)}</svg>}
export function Garland({n,side=''}:{n:number,side?:string}){
 if(!Number.isInteger(n)||!options[n]||!n)return null;
 return <span className={'rpGarland '+side} aria-hidden="true">{[0,1,2,3,4].map(k=><Mark key={k} n={k%2?4:n}/>)}</span>
}
export function Atelier({d,seed,apply,close,tell}:any){
 const original=valid(d['me:color'])?d['me:color']:seed;
 const [wheel,set]=useState(()=>hsv(original)),[draft,type]=useState(original.toUpperCase()),[changed,touch]=useState(false);
 const [deco,choose]=useState<number>(d['me:decor']||0),[dark,night]=useState<boolean>(valid(d['me:color'])?!!d['me:dark']:d['me:theme']>=14);
 const value=paint(wheel),rad=wheel.h*Math.PI/180;
 function adjust(next:typeof wheel){set(next);type(paint(next));touch(true)}
 function point(e:PointerEvent<HTMLDivElement>){
  const box=e.currentTarget.getBoundingClientRect(),x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5;
  adjust({...wheel,h:(Math.atan2(x,-y)*180/Math.PI+360)%360,s:Math.min(1,2*Math.hypot(x,y))})
 }
 function select(s:string){type(s.toUpperCase());if(valid(s)){set(hsv(s));touch(true)}}
 const colors=customStyle(value,dark);
 return <div className="rpStudio stack">
 <div className={'rpSample'+(dark?' nightB':'')} style={colors}>
 <Garland n={deco}/><span>Pratinjau</span><strong>Bloom</strong><b><Check/>Hari ini</b></div>
 <div className="rpRow">
 <div className="rpWheel" aria-hidden="true" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);point(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))point(e)}}>
 <i style={{opacity:1-wheel.v}}/><b style={{background:value,left:50+50*wheel.s*Math.sin(rad)+'%',top:50-50*wheel.s*Math.cos(rad)+'%'}}/></div>
 <div className="rpTone">
 <div className="rpPick"><input aria-label="Pilih warna" type="color" value={value} onChange={e=>select(e.target.value)}/>
 <input aria-label="Kode warna HEX" maxLength={7} value={draft} aria-invalid={!valid(draft)} onChange={e=>select(e.target.value)}/></div>
 <label>Kecerahan<input type="range" min="0" max="100" value={Math.round(wheel.v*100)} onChange={e=>adjust({...wheel,v:+e.target.value/100})}/></label>
 <div className="rpModes">{['Terang','Gelap'].map((s,i)=><button key={s} aria-pressed={dark===!!i} onClick={()=>{night(!!i);touch(true)}}>{i?<MoonStar/>:<Sun/>}{s}</button>)}</div>
 </div></div>
 <div className="rpSwatches">{swatches.map(s=><button key={s} onClick={()=>select(s)} style={{background:s}} aria-label={'Warna '+s} aria-pressed={value===s}/>)}</div>
 <small>{valid(draft)?'Geser di roda atau masukkan kode HEX. Bloom menyesuaikan kontras teks dan tombol.':'Masukkan enam angka atau huruf A–F setelah #, misalnya #EE619D.'}</small>
 <h3>Hiasan</h3>
 <div className="rpMotifs">{options.map((s,i)=><button key={s} aria-pressed={deco===i} onClick={()=>choose(i)}><Mark n={i}/>{s}</button>)}</div>
 <button className="btn" disabled={!valid(draft)} onClick={()=>{apply({'me:decor':deco,...changed?{'me:color':value,'me:dark':dark}:{}});close();tell('Tampilan disimpan')}}><Palette/>Simpan tampilan</button>
 </div>
}
