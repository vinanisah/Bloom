import raw from './regions.json';

export const areas=raw as unknown as Record<string,[string,string,number]>;
export const regionIDs=Object.keys(areas);
export const zoneText=['WIB','WITA','WIT'];
export const baseNu='https://jadwalsholat.nu.or.id/';
const months=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
export type MonthRows=Record<string,string[]>;
export function slug(s:string){
 return s.toLowerCase().trim().replace(/^kab(?:upaten)?\.?\s+/,'kab ').replace(/^kota (administrasi )?jakarta /,'jakarta ').replace(/^kab (administrasi )?kepulauan seribu$/,'kepulauan seribu').replace(/[^a-z0-9]+/g,"-").slice(0,70)
}
export const known=(id:string)=>Object.hasOwn(areas,id);
export function validRequest(id:string,ym:string){
 return known(id)&&/^(?:19\d{2}|20\d{2}|21\d{2}|2200)-(?:0[1-9]|1[0-2])$/.test(ym)
}
export function scheduleURL(id:string,ym:string){
 if(!validRequest(id,ym))return baseNu;
 return baseNu+id+'/'+ym.slice(0,4)+'/'+Number(ym.slice(5,7))
}
export const lengthOf=(ym:string)=>new Date(Date.UTC(+ym.slice(0,4),+ym.slice(5),0)).getUTCDate();
const stamp=(ym:string,n:number)=>ym+'-'+String(n).padStart(2,'0');
const bad=():never=>{throw Error('format')};
export function verifyRows(ym:string,rows:MonthRows){
 if(!rows||Object.keys(rows).length!==lengthOf(ym))return bad();
 for(let n=1;n<=lengthOf(ym);n++){
  const t=rows[stamp(ym,n)];
  if(!Array.isArray(t)||![8,9].includes(t.length)||!t.slice(0,8).every((v,j)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)&&(!j||t[j-1]<v)))return bad();
  if(t.length===9&&(typeof t[8]!=='string'||t[8].length>48))return bad()
 }
 return rows
}
const clean=(s:string)=>s.replace(/<[^>]*>/g,'').replace(/&#x27;|&#39;|&apos;/gi,"'").replace(/&nbsp;|\s+/g,' ').trim();
export function readNu(html:string,id:string,ym:string):MonthRows{
 if(!validRequest(id,ym)||typeof html!=='string'||html.length>1500000)return bad();
 const canonical=html.match(/<link\b[^>]*\brel=["']canonical["'][^>]*>/i)?.[0].match(/\bhref=["']([^"']+)["']/i)?.[1];
 if(canonical!==scheduleURL(id,ym))return bad();
 const local=html.match(/Waktu dalam\s+(WIB|WITA|WIT)\s*\(/)?.[1];
 if(local!==zoneText[areas[id][2]-7])return bad();
 const year=+ym.slice(0,4),m=+ym.slice(5),table=html.match(/<table\b[^>]*>([\s\S]*?)<\/table>/i)?.[1]||'';
 const cap=clean(table.match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i)?.[1]||'');
 if(!cap.includes(months[m-1]+' '+year))return bad();
 let hijriYear=Number(cap.match(/\b(1[23456]\d{2}) H\b/)?.[1]||'');
 const cells=[...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map(r=>[...r[1].matchAll(/<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(x=>clean(x[1])));
 const head=cells.shift()?.join(' ').toLowerCase()||'';
 if(!/^hari masehi hijriah imsak subuh terbit dhuha zuhur ashar maghrib isya$/.test(head))return bad();
 const rows:MonthRows={};let hm='';
 for(const [i,cols] of cells.entries()){
  const [weekday,date,hijri,...times]=cols;
  if(cols.length!==11||Number(date.match(/^\d{1,2}\b/)?.[0])!==i+1)return bad();
  if(weekday.replace('Ahad','Minggu').replace(/['’]/g,'')!==['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][new Date(Date.UTC(year,m-1,i+1)).getUTCDay()])return bad();
  const h=hijri.match(/^([1-9]|[12]\d|30)(?:\s+([a-zA-Z'. ’-]{2,24}))?$/);
  if(h?.[2]){if(hm&&/^Muharr?am$/i.test(h[2])&&hijriYear)hijriYear++;hm=h[2]}
  if(h&&hm)times.push(h[1]+' '+hm+(hijriYear?' '+hijriYear+' H':''));
  rows[stamp(ym,i+1)]=times
 }
 return verifyRows(ym,rows)
}
export function monthsNeeded(today:string,selected:string){
 const result=new Set([today.slice(0,7),selected.slice(0,7)]);
 if(lengthOf(today.slice(0,7))-(+today.slice(-2))<=6){
  result.add(new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7),1)).toISOString().slice(0,7))
 }
 return [...result]
}

// Local point-in-polygon only. Never send the browser position to a server.
export type RegionsMap=Record<string,[number[],number[][][]]>;
export function locateRegion(map:RegionsMap,lat:number,lon:number,accuracy:number){
 const x=lon*1e4,y=lat*1e4,found:string[]=[];
 let nearest=Infinity;
 if(![lat,lon,accuracy].every(Number.isFinite)||accuracy<0)return null;
 for(const [id,[[left,bottom,right,top],polys]] of Object.entries(map)){
  if(x<left||y<bottom||x>right||y>top||!known(id))continue;
  for(const poly of polys){
   let inside=false,dist=Infinity;
   for(const ring of poly){
    for(let i=2;i<ring.length;i+=2){
     const a=ring[i-2],b=ring[i-1],c=ring[i],d=ring[i+1];
     if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
     const u=c-a,v=d-b,k=Math.min(1,Math.max(0,((x-a)*u+(y-b)*v)/(u*u+v*v||1)));
     dist=Math.min(dist,(x-a-k*u)**2+(y-b-k*v)**2)
    }
   }
   if(inside){found.push(id);nearest=Math.min(nearest,Math.sqrt(dist)*10.8);break}
  }
 }
 if(found.length!==1)return null;
 return {id:found[0],uncertain:nearest<accuracy+350||accuracy>6000}
}
