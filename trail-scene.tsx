"use client";
import {useState,useEffect,useRef,useId} from 'react';
import {Plus,Star,Check} from 'lucide-react';
import type {Period} from './trail-data';

type Stop=Period & {record:any,pinned:boolean};
function Scenery({w,h,phase,path}:{w:number,h:number,phase:number,path:string}){
 const id=useId().replace(/[^a-z0-9]/gi,'');
 const ref=(key:string)=>'url(#'+id+key+')';
 const dark=phase===5,dusk=phase===4||phase===0;
 const sky=dark?['#272850','#59588b','#c48db0']:dusk?['#b9b6e9','#f9c5d6','#ffe7c2']:phase===3?['#98d4ea','#f9dcce','#fff2c8']:['#9fd7f7','#d5edf9','#fff3cb'];
 const shade=dark?'#45416e':dusk?'#957eb0':'#6685af',snow=dark?'#c1c7fb':'#fffaf2';
 const meadow=dark?'#344766':dusk?'#8d9990':'#75b299';
 const size=Math.min(1.16,w/690+.29),sunX=w*.16,sunY=Math.min(h*.145,88);
 const gradients:Record<string,string[]>={
  sky,peak:dark?['#8282bd','#585187','#393760']:dusk?['#e2aed0','#b9a1d4','#9a93be']:['#b1bfef','#91aadd','#718dbb'],
  far:dark?['#8d87af','#60577e']:dusk?['#f6c7d4','#c6acce']:['#e4dce7','#a3bed3'],
  grass:dark?['#5d6280','#273c53']:dusk?['#dad3a2','#94b593']:['#d1e49d','#82be90'],
  river:dark?['#868ecc','#696898']:['#ace1dc','#75bfc4']
 };
 const pine=(x:number,y:number,s:number,color:string,i:number)=><g key={i} transform={'translate('+x+' '+y+') scale('+s+')'}>
  <rect x="-2" y="-36" width="4" height="36" rx="2" fill={dark?'#383153':'#765768'}/>
  <path d="M0-79L-13-51L-8-53L-20-31L-12-34L-28-9Q-3-15 25-9L12-34L20-31L8-54L13-51Z" fill={color}/>
  <path d="M0-79L-13-51L-8-53L-20-31L-12-34L-28-9L0-13Z" fill="#e9fff0" opacity=".19"/></g>;
 return <svg className="ltArt" viewBox={'0 0 '+w+' '+h} preserveAspectRatio="none" aria-hidden="true">
  <defs>
   {Object.entries(gradients).map(([name,colors])=><linearGradient id={id+name} key={name} x1="0" x2="0" y1="0" y2="1">
   {colors.map((c,i)=><stop key={c} offset={i/(colors.length-1)} stopColor={c}/>)}</linearGradient>)}
   <radialGradient id={id+'shine'}><stop stopColor="#fffbc3" stopOpacity=".83"/><stop offset="1" stopColor="#fff6c1" stopOpacity="0"/></radialGradient>
   <g id={id+'cloud'}><path d="M-68 0Q-65-14-44-12Q-38-27-21-23C-9-61 40-50 41-20Q56-21 60-8Q72-10 80 0Z" fill="#fffcfc"/><path d="M-66 0Q3-9 80 0Q10 8-66 0" fill="#e6e2f3"/></g>
   <g id={id+'bloom'}>{[0,72,144,216,288].map(a=><ellipse key={a} cy="-3.8" rx="2.7" ry="3.8" transform={'rotate('+a+')'}/>)}
   <circle r="2.8" fill="#ffbb66"/></g>
  </defs>
  <rect width={w} height={h*.68} fill={ref('sky')}/>
  <circle cx={sunX} cy={sunY} r={size*117} opacity={dark?.42:.92} fill={ref('shine')}/>
  <g transform={'translate('+sunX+' '+sunY+') scale('+size+')'}>
  {dark?<path d="M16 -30A34 34 0 1 0 33 8A29 29 0 0 1 16 -30" fill="#fff3c3"/>:<circle r="32" fill="#fff5ba"/>}
  </g>
  {dark?Array.from({length:48},(_,i)=><path key={i} transform={'translate('+((i*127.8+12)%w)+' '+(10+i*43.7%(h*.42))+') scale('+(i%4*.35+.35)+')'} d="M0-4Q0 0 3 0Q0 0 0 4Q0 0-3 0Q0 0 0-4" fill="#fff7d7"/>):
  [0,1,2].map(i=><path key={i} d="M-8-4Q-3-5 0 0Q3-6 9-6" transform={'translate('+(w*.72+i*23*size)+' '+(sunY+[0,-13,4][i]*size)+') scale('+size+')'} stroke="#5b6d95" strokeWidth="1.8" strokeLinecap="round" fill="none"/>)}
  {[[.052,.27,.75],[.32,.19,.47],[.9,.24,1],[.66,.32,.49]].map(([x,y,s],i)=><use key={i} href={'#'+id+'cloud'} transform={'translate('+x*w+' '+h*y+') scale('+size*s+')'} opacity={dark?.13:.67}/>)}
  <g transform={'scale('+w/1000+' '+h/500+')'}>
   <path d="M0 144L75 212L153 160L295 255L410 230L617 271L765 158L846 213L934 134L1000 186V368H0Z" fill={ref('far')}/>
   <path d="M0 144L75 212L100 312L0 273ZM152 160L295 255L183 224ZM765 158L846 213L911 325L790 244ZM934 134L1000 186V265Z" fill={shade} opacity=".24"/>
   <path d="M111 193L153 160L201 192L161 182L154 191L141 181ZM884 179L934 134L982 172L941 162L932 169L924 159Z" fill={snow} opacity=".7"/>
   <path d="M0 251L96 207L246 286L405 333L672 271L800 224L922 274L1000 227V390H0Z" fill={dark?'#635a85':'#a5b6ce'}/>
   <path d="M-20 365L159 268L266 229L320 195L376 174L520 87L673 177L768 243L1020 356L1000 418H0Z" fill={ref('peak')}/>
   <path d="M520 87L673 177L768 243L1020 356L991 384L624 369L579 282L602 242L540 184Z" fill={shade}/>
   <path d="M534 149L419 242L374 256L345 302L248 324L360 231L387 217Z" fill="#fff4f4" opacity=".13"/>
   <path d="M376 174L520 87L674 178L611 164L576 179L519 144L487 152L461 141L427 175L422 160Z" fill={snow}/>
   <path d="M520 87L674 178L610 164L576 179L519 144L549 145L538 128L584 137Z" fill="#b9c6eb" opacity=".62"/>
   <path d="M0 304Q168 311 369 375L674 383Q870 296 1000 284V396H0Z" fill={dark?'#374360':'#6789a4'}/>
   <path d="M0 328L250 349L496 366L1000 322V421H0Z" fill={dark?'#464879':'#77a99f'}/>
   <path d="M0 362Q592 374 1000 346V439H0Z" fill={ref('river')}/>
   <path d="M0 377H269M187 390H438M602 383H915M705 376H829M10 398H120" stroke={snow} opacity=".4" strokeWidth="2"/>
   <path d="M0 401Q193 366 461 424Q896 357 1000 378V500H0Z" fill={meadow}/>
   <path d="M0 425Q224 370 479 426T1000 396V500H0Z" fill={ref('grass')}/>
   <path d="M0 450Q148 505 509 449Q758 408 1000 476V501H0Z" fill={dark?'#293b58':'#63a987'} opacity=".4"/>
   <path d="M887 411Q825 435 767 437T712 448Q780 483 636 510H567Q730 475 691 448Q676 439 758 433T887 411" fill={dark?'#92819d':'#fbe4ad'} opacity=".7"/>
  </g>
  {[[.032,.884,.95],[.081,.87,.65],[.138,.84,.35],[.221,.83,.43],[.24,.83,.29],[.76,.802,.6],[.8,.794,.37],[.94,.831,.61],[.978,.851,1.08],[.72,.83,.36]].map(([x,y,z],i)=>pine(x*w,y*h,size*z,dark?'#262e51':['#356e6b','#3d806e','#2e6168'][i%3],i))}
  <g transform={'translate('+(w*.862)+' '+(h*.834)+') scale('+size*.9+')'}>
   <ellipse cy="1" rx="50" ry="6" fill="#434365" opacity=".22"/>
   <path d="M15-33V-58H24V-32" fill="#835576"/>
   <rect x="-33" y="-32" width="68" height="32" fill="#f3c09c"/>
   <path d="M-41-28L-18-55H20L43-28Z" fill="#a14970"/><path d="M-36 0V-31L-18-51L1-31V0Z" fill="#fff2d8"/>
   <path d="M-42-27L-18-54L5-27" stroke="#db6a89" strokeWidth="6" strokeLinejoin="round" fill="none"/>
   <path d="M-25 0V-13A7 7 0 1 1-11-13V0" fill="#7d526b"/>
   <path d="M9-20H27V-8H9Z" fill="#fff295" stroke="#a56960" strokeWidth="2"/><path d="M18-20V-8M9-14H27" stroke="#a56960" strokeWidth="2"/>
   <path d="M19-67C0-79 19-89 22-78C33-86 35-74 19-67Z" fill="#f588a8"/>
  </g>
  {Array.from({length:Math.round(w/17)},(_,i)=>{
   const x=(i*119.83+33)%w,y=h-(i*47.2%(h*.096)+3);
   return <use key={i} href={'#'+id+'bloom'} transform={'translate('+x+' '+y+') scale('+(size*(i%5+4)/11)+')'} fill={['#fff6d1','#ffc4d6','#fffefa'][i%3]} opacity={dark?.57:.93}/>
  })}
  <g transform={'translate('+w*.52+' '+h*.174+')'}>
   <path d="M0 0V-39" stroke="#664861" strokeWidth="2.5"/><path d="M1-38Q14-42 31-29Q14-30 1-21Z" fill="#e95583"/>
   <circle cy="-40" r="3.4" fill="#ffe294"/>
  </g>
  <path d={path} fill="none" stroke={dark?'#817399':'#557692'} strokeWidth="6" opacity=".31" strokeLinecap="round"/>
  <path d={path} fill="none" stroke="#fffdf5" strokeWidth="3.6" strokeDasharray=".15 8" strokeLinecap="round"/>
 </svg>
}

export function TrailScene({points,today,phase,onPick}:{points:Stop[],today:string,phase:number,onPick:(p:Stop)=>void}){
 const host=useRef<HTMLDivElement>(null),[w,size]=useState(760);
 useEffect(()=>{
  const box=host.current!;
  const fit=()=>{if(box.clientWidth)size(box.clientWidth)};
  fit();if(typeof ResizeObserver==='undefined')return;
  const ro=new ResizeObserver(fit);ro.observe(box);return ()=>ro.disconnect()
 },[]);
 const narrow=w<505,n=points.length;
 const h=Math.round(Math.max(narrow?365:375,Math.min(465,w*.478),((n-1)*(narrow?55:48)+110)/.826));
 const finish=h*.174,base=h-Math.min(.215*h,98);
 const nodes=points.map((p,i)=>{
  const last=i===n-1,left=i%2===0;
  const x=last?w*.52:w*(left?(narrow?.435:.328)+Math.sin(i*3.4)*.042:(narrow?.565:.655)-Math.cos(i*3.8)*.04);
  const y=n===1?finish+29:base-(base-finish-12)*i/(n-1);
  const span=Math.max(0,Math.min(narrow?150:222,(left?x:w-x)-(narrow?28:46)));
  return {p,left,x,y,span}
 });
 const coords=[{x:w*(narrow?.58:.46),y:h-34},...nodes];
 let path='M'+coords[0].x+' '+coords[0].y;
 coords.slice(1).forEach(({x,y},i)=>{
  const v=coords[i],d=(v.y-y)*.6;
  if(n===1)path+=' C'+w*.75+' '+h*.73+' '+w*.18+' '+h*.5+' '+x+' '+y;
  else path+=' C'+v.x+' '+(v.y-d)+' '+x+' '+(y+d)+' '+x+' '+y
 });
 path+=' L'+w*.52+' '+finish;
 return <div ref={host} className="ltScene" style={{height:h}} role="group" aria-label="Jalur kenangan dari kaki gunung ke puncak">
  <Scenery w={w} h={h} phase={phase} path={path}/>
  <img className="ltRabbit" alt="" style={{left:narrow?"58%":"46%",maxHeight:h*.177}} src="./public/hike.webp"/>
  {nodes.map(({p,left,x,y,span})=>{
   const locked=p.start>today,now=p.start<=today&&p.end>=today;
   const title=p.record?.title||(locked?'Belum tiba':'Isi momen');
   return <button key={p.id} type="button" className={'ltNode '+(left?'ltLeft':'ltRight')+(p.record?' ltFilled':'')+(now?' ltNow':'')}
   disabled={locked} title={p.long+' · '+title} data-at={p.start} aria-label={p.long+' · '+title}
   style={{top:y,left:left?x-span-15:x-15,width:span+30}} onClick={()=>onPick(p)}>
    <span className="ltLabel"><b>{p.label}</b><span>{title}</span></span>
    <span className="ltGem">{locked?<span/>:p.pinned?<Star fill="currentColor"/>:p.record?<Check/>:<Plus/>}</span>
   </button>
  })}
 </div>
}
