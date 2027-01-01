import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
const bundled=await build({stdin:{contents:"export * from './app/sky';export * from './app/nu-data';export * from './app/trail-data';export * from './app/rhythm';export * from './app/paint.js';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'cjs',jsx:'automatic'});
let mod={exports:{}};
new Function("module","exports","require",bundled.outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
const {projection,atlas,names,clock,phaseFor,phenomena,parseMonthly,holidays,paint}=mod.exports;
assert.equal(names.length,88);
let dots=0;
for(const name of names){
 const {pts,lines,stars}=projection(name);
 assert.equal(pts.length,stars.length);assert(lines.length);
 assert(pts.flat().every(n=>Number.isFinite(n)&&Math.abs(n)<=.50000001));
 assert(lines.flat().every(i=>pts[i]));assert(stars.every(x=>Number.isInteger(x[2])&&x[2]>0&&Number.isFinite(x[3])));
 dots+=stars.length
}
const belt=[25930,26311,26727].map(i=>projection("Ori").stars.find(x=>x[2]===i));
assert(belt.every(Boolean));assert(belt[0][0]<belt[1][0]&&belt[1][0]<belt[2][0]);
const ev=phenomena(2027);
assert(ev.some(e=>e.date==='2027-08-02'&&e.title.includes('Matahari')));
assert.equal(ev.filter(e=>e.title==='Purnama').length,12);
for(const y of [1900,2026,2028,2200])assert(phenomena(y).length>50);
assert.equal(phaseFor('2027-08-02').percent,0);
for(const place of ['Kota Semarang','Kabupaten Semarang']){
 const d={'sky:city':place};let jan=[];
 for(let i=0;i<365;i++){
   const date=new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10);
   const times=clock(d,new Date(date)).row(date);assert(times.length>=8);
   assert(times.slice(0,8).every((t,j)=>/^\d\d:\d\d$/.test(t)&&(!j||t>times[j-1])));
   if(i<31)jan.push(i+1+" "+times.slice(0,8).join(" "));
   for(const [idx,step] of [1,2,4,5,6,7].entries()){
     const c=clock(d,new Date(date+'T'+times[step]+':00+07:00'));
     assert.equal(c.phase,idx);if(i<364&&idx===5)assert.equal(c.next.name,'Subuh besok')
   }
 }
 assert.equal(Object.keys(parseMonthly(jan.join('\n'),'2027-01')).length,31);
 assert.throws(()=>parseMonthly(jan.slice(1).join('\n'),'2027-01'));
}
assert(!clock({'sky:city':'Kota lain'},new Date('2027-01-01')).valid);
assert.equal(clock({},new Date('2028-01-01')).next,null);
assert.equal(Object.keys(holidays).filter(x=>x.startsWith('2027')).length,26);
assert(!holidays['2028-01-05']);
console.log('PASS 88 constellations,',dots,'positions, Belt, events in 1900–2200, holidays, 730 days x six transitions, missing schedules');
if(process.env.BLOOM_CANVAS){
 const {createCanvas}=createRequire(import.meta.url)(process.env.BLOOM_CANVAS);globalThis.devicePixelRatio=1;
 const fs=await import('node:fs');
 for(const [w,h] of [[1060,337],[488,238]])for(let world=0;world<8;world++)for(let i=0;i<6;i++){
  const c=createCanvas(w,h);c.clientWidth=w;c.clientHeight=h;
  paint(c,i,world,projection('Ori'),i,i*20,world%5,world===2);
  if(world===1&&(i===5||i===1))fs.writeFileSync('../qa/sample-'+w+'-'+i+'.png',c.toBuffer('image/png'));
 }
 console.log('PASS 96 canvas configurations');
}

{
 const {areas,validRequest,monthsNeeded,locateRegion,slug,readNu,scheduleURL}=mod.exports;
 const map=createRequire(import.meta.url)('../public/batas-nu.json');
 assert.equal(Object.keys(areas).length,514);
 assert.deepEqual(Object.keys(map).sort(),Object.keys(areas).sort());
 for(const [id,[city,province,zone]] of Object.entries(areas)){
  assert.equal(slug(city),id);assert(province);assert([7,8,9].includes(zone));
  assert(validRequest(id,'2028-01'));
 }
 assert.equal(slug('Kota Administrasi Jakarta Pusat'),'jakarta-pusat');
 assert.equal(slug('Kabupaten Semarang'),'kab-semarang');
 assert.deepEqual(locateRegion(map,-6.98,110.41,40),{id:'kota-semarang',uncertain:false});
 assert.equal(locateRegion(map,-7.135,110.407,40).id,'kab-semarang');
 assert.equal(locateRegion(map,-7.135,110.407,9000).uncertain,true);
 assert.equal(locateRegion(map,-2.54,140.7,50).id,'kota-jayapura');
 assert.equal(locateRegion(map,0,0,50),null);
 assert.deepEqual(monthsNeeded('2027-12-28','2027-12-28'),['2027-12','2028-01']);
 assert.deepEqual(monthsNeeded('2028-02-01','2026-12-01'),['2028-02','2026-12']);
 assert(!validRequest('area-test','2028-01'));assert(!validRequest('kota-makassar','2028-00'));
 // Synthetic times for parsing tests only.
 const fields='Hari Masehi Hijriah Imsak Subuh Terbit Dhuha Zuhur Ashar Maghrib Isya'.split(' ');
 const tr=(items)=>'<tr><td>'+items.join('</td><td>')+'</td></tr>';
 const ticks='04:15 04:25 05:36 06:05 12:00 15:15 18:00 19:10'.split(' ');
 const table='<link rel="canonical" href="'+scheduleURL('kota-makassar','2028-02')+'">Waktu dalam WITA (test)<table><caption>Februari 2028</caption>'+tr(fields)+Array.from({length:29},(_,i)=>tr([['Ahad','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'][new Date(Date.UTC(2028,1,i+1)).getUTCDay()],i+1,'-',...ticks])).join('')+'</table>';
 const parse=html=>readNu(html,'kota-makassar','2028-02');
 const rows=parse(table);
 assert.deepEqual(rows['2028-02-29'],ticks);
 assert.throws(()=>parse(table.replace('WITA','WIB')));
 assert.throws(()=>parse(table.replace('kota-makassar','kota-semarang')));
 assert.throws(()=>parse(table.replace('Februari 2028','Februari 2027')));
 assert.throws(()=>parse(table.replace('04:25','04:10')));
 assert.throws(()=>parse(table.replace('<td>29</td>','<td>28</td>')));
 assert.throws(()=>parse(table.replace('Selasa','Rabu')));
 const network={cacheFor:()=>({rows})},d={'sky:city':'Kota Makassar','sky:zone':8};
 const instant=new Date('2028-02-28T20:26:00Z');
 assert.equal(clock(d,instant,network).phase,0);
 const key='kota-makassar:8:2028-02';
 d['table:'+key]={'2028-02-29':['04:20','04:30',...ticks.slice(2)]};
 assert.equal(clock(d,instant,network).phase,5);
 d['automatic:'+key]=true;
 assert.equal(clock(d,instant,network).phase,0);
 console.log("PASS 514 regions, GPS, zone, leap day, rollover, table checks, sky and personal imports");
}

{
 const {count,normal,range,adjacent,validView,pathPage,period,createEntry,highlight,belongs,caption}=mod.exports;
 const now='2027-01-01',annual=normal(0,now),monthly=normal(1,'2024-02-29');
 assert.equal(caption(annual),'2023 – 2027');
 assert.equal(caption(adjacent(annual,-1,now)),'2018 – 2022');
 assert.equal(adjacent(annual,1,now),null);
 assert.equal(pathPage(monthly,0).total,12);
 assert.equal(pathPage(monthly,0).points[1].end,'2024-02-29');
 const days=range(3,'2024-01-01','2024-12-31');
 assert.equal(pathPage(days,0).total,366);
 assert.equal(pathPage(days,30).points.at(-1).start,'2024-12-31');
 assert.equal(pathPage(days,30).points.length,6);
 assert.equal(count(1,'2023-12-01','2024-02-01'),3);
 const weekView=range(2,'2026-12-31','2027-01-01');
 const w=pathPage(weekView,0);
 assert.equal(w.total,1);assert.equal(w.points[0].start,'2026-12-28');assert.equal(w.points[0].end,'2027-01-03');
 assert(validView(normal(3,'2026-12-31'),'2026-12-31'));
 assert(!validView(range(3,'2026-05-02','2026-05-01'),now));
 for(const today of ['1900-01-01','2024-02-29','2026-12-31',now]){
  for(let i=0;i<4;i++)assert(validView(normal(i,today),today),today+' '+i)
 }
 const y=period(0,'2023-01-01'),m=period(1,'2023-01-01'),day=period(3,'2023-01-01');
 const entry=(unit,point,exact='',id='abc')=>createEntry(unit,point,now,exact,'Wisuda','',id,99);
 const a=entry(0,y),b=entry(1,m),c=entry(2,w.points[0]),full=entry(3,day);
 assert.equal(a['life:abc'].date,'2023');
 assert.equal(b['life:abc'].date,'2023-01');
 assert.equal(c['life:abc'].weekOf,'2026-12-28');
 assert(belongs(c['life:abc'],2,w.points[0]));
 assert(!belongs(a['life:abc'],1,m));assert(!belongs(b['life:abc'],3,day));
 assert.equal(full['moment:2023-01-01:abc'].date,'2023-01-01');
 assert.throws(()=>entry(1,m,'2023-02-02'));
 assert.throws(()=>entry(2,w.points[0],'2027-01-02'));
 assert.throws(()=>entry(0,period(0,'2028-01-01')));
 const opts=[{key:'life:xyz'},{key:'life:abc',favorite:true}];
 assert.equal(highlight(opts,null),opts[1]);
 assert.equal(highlight(opts,{hidden:true}),null);
 assert.equal(highlight(opts,{key:'life:xyz'}),opts[0]);
 assert.equal(highlight(opts.slice(0,1),a[y.id]),opts[0]);
 console.log('PASS Life Timeline, multi-year ranges, day/month/week precision, leap years, paging, pins and future-date guards')
}
