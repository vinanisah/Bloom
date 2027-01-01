import {useRef,useLayoutEffect,useState} from "react";
export function Bow(){
  return <svg viewBox="0 0 60 54" width="46" height="43" fill="#f89ab9" stroke="#d85682" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
    <path d="M28 22Q16 39 9 39L16 42L16 49Q27 42 31 24 M30 23Q37 44 45 48L45 40L53 39Q43 34 34 20"/>
    <path d="M31 19C15 1 6 2 5 12L3 24C3 33 13 35 30 24C45 35 57 34 57 25L54 12C52 3 42 4 31 19Z"/>
    <path d="M12 12Q20 14 24 21M48 12Q39 15 36 21M14 27L25 23M37 23L47 27" fill="none" strokeLinecap="round"/>
    <rect x="24" y="16" width="13" height="12" rx="5" fill="#ffb9d0"/>
    <path stroke="white" d="M9 15Q8 9 14 10M48 9Q51 10 51 14M28 19L30 19" strokeLinecap="round" fill="none"/>
  </svg>
}
export function Hearts(){
  return <svg aria-hidden="true" className="love" width="51" height="46" viewBox="0 0 55 46" fill="none" stroke="#ee7398" strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 39C-4 5 13 1 17 23C28 5 45 26 10 39Z" transform="rotate(-7 17 20)"/><path fill="#ef749a" stroke="none" d="M35 18C29 0 40-1 40 9C48-1 56 12 35 18Z"/>
  </svg>
}
export function PrayerIcon({n}:{n:number}){
  const cloud=<path d="M13 32C4 33 4 23 11 23C12 16 23 15 25 22C30 18 34 22 34 25C41 24 42 33 35 32Z" fill="#fffaf8" stroke="currentColor" strokeWidth="1.4"/>;
  const sun=(x=21,y=21,r=9)=><g transform={'translate('+x+' '+y+')'} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle r={r} fill={n===3?"#ff957f":"#ffd362"} strokeWidth="1.3"/>{Array.from({length:12},(_,i)=><path d={'M0 -'+(r+4)+'v-3.7'} key={i} transform={'rotate('+i*30+')'}/>)}</g>;
  return <svg className="picon" viewBox="0 0 42 42" width="42" height="42" fill="none" aria-hidden="true" style={{color:["#d98aab","#eca635","#ef9845","#ed8668","#9281d6"][n]}}>
    {n===0?<><path d="M22 5C-3 8 8 35 26 21Q13 20 22 5" fill="#ffcbd4" stroke="currentColor" strokeWidth="1.6"/>{cloud}<path d="m29 6 1.5 4L35 11l-4 1.5-2 4-1-4-4-1.5 4-1Z" fill="currentColor"/></>:n===1?sun():n===2?<>{sun(19,18,8)}{cloud}</>:n===3?<><clipPath id="half"><rect width="42" height="26"/></clipPath><g clipPath="url(#half)">{sun(21,26)}</g><path d="M4 27H38 M9 32H33 M16 37H26" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/></>:<>
    <path d="M18 6C-5 12 5 46 28 35Q34 32 36 25C19 30 12 15 18 6Z" fill="#b9a5f3" stroke="#9781d4" strokeWidth="1.6"/>
    <path d="M28 4l2.2 5L36 10l-4.5 4 .8 5-4.5-2.4-5 2.4 1-5-4-4 5.8-1Z" fill="#ffcc62"/><circle cx="37" cy="20" r="1.7" fill="currentColor"/></>}
  </svg>
}
export function Mood({index:i}:{index:number}){
  return <svg viewBox="0 0 48 48" width="43" height="43" aria-hidden="true">
    <circle cx="24" cy="24" r="21" fill={["#c4b7e9","#a6cfed","#ffdc85","#ffba8a","#ff9db4"][i]}/>
    <g stroke="#724957" strokeWidth="2.5" fill="none" strokeLinecap="round">
      {i>=3?<path d="M12 21q3-6 6 0m12 0q3-6 6 0"/>:i===1?<path d="M12 20q3 4 6 0m12 0q3 4 6 0"/>:<path d="M15 19v2m18-2v2"/>}
      <path d={["M18 32Q24 24 30 32","M20 30q4-3 8 0","M20 29h8","M18 27q6 9 12 0","M17 26Q24 28 31 26Q25 41 17 26Z"][i]} fill={i===4?"#904354":"none"}/>
    </g>
    <g fill="#ff747d" opacity=".6"><ellipse cx="12" cy="26" rx="4" ry="2.6"/><ellipse cx="36" cy="26" rx="4" ry="2.6"/></g>
    {i===0&&<path d="M15 24Q8 34 15 34Q21 34 15 24" fill="#f0fbff"/>}
  </svg>
}
export function Trail({pct}:{pct:number}){
  const ref=useRef<SVGPathElement>(null);
  const [pos,set]=useState({x:431,y:306});
  useLayoutEffect(()=>{if(ref.current){const p=ref.current.getPointAtLength(ref.current.getTotalLength()*pct/100);set({x:p.x,y:p.y})}},[pct]);
  const curve="M431 306 C558 311 698 272 619 250 S557 214 671 193 S728 160 679 150 S654 114 677 78";
  return <div className="scene" aria-hidden="true">
    <img src="./public/hill.webp" className="hill" alt=""/>
    <svg className="trail" viewBox="0 0 1000 333" preserveAspectRatio="none" fill="none" strokeLinecap="round">
      <path d={curve} ref={ref} stroke="#fff" strokeWidth="3.8" strokeDasharray="1 8"/>
      <path d={curve} stroke="#ed6395" strokeWidth="4" pathLength="100" strokeDasharray={pct+" 101"} opacity={pct?1:0}/>
      {[[619,250],[671,193],[679,150]].map(([x,y])=><g key={y}><circle cx={x} cy={y} r="5" fill="#ef7fa6" stroke="#fff" strokeWidth="2.5"/></g>)}
    </svg>
    <div className={'hiker '+(pct>70?'close':'')} style={{left:pos.x/10+'%',top:pos.y/3.33+'%'}}><span>{pct}%</span><img alt="" src="./public/hike.webp"/></div>
  </div>
}
