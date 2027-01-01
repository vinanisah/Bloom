import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
const {outputFiles}=await build({stdin:{contents:"export * from './app/report-data'; export * from './app/report-office';export * from './app/report-pdf';export * from './app/atelier';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'cjs',jsx:'automatic'});
const mod={exports:{}};
new Function("module","exports","require",outputFiles[0].text)(mod,mod.exports,createRequire(import.meta.url));
const {rowsFor,monthEnd,excel,word,pdf,customStyle}=mod.exports;
assert.equal(monthEnd('2028-02'),'2028-02-29');
assert.equal(monthEnd('2100-02'),'2100-02-28');
const d={'count:1':{title:'Seminar',date:'2028-02-29',time:'08:15'},'count:2':{title:'Liburan',date:'2028-03-01'},
 'dream:2028-02-29:one':'private-1','dreamname:2028-02-29:one':'private-2','journal:2028-02-28':'Bunga & langit','me:name':'settings','word:2028':'Tenang','budget:2028-02':500000,
 'cycle:periods':[{start:'2028-02-25',end:'2028-03-01',note:'hello'}],'archive:1':{body:'sealed',date:'2028-02-28'}};
const from='2028-02-28',until='2028-02-29',rows=rowsFor(d,from,until,'2028-03-01');
assert.equal(rows.length,3);
assert(!/private-|sealed|settings|Liburan|Tenang/.test(JSON.stringify(rows)));
assert(rows.some(x=>x.title==='Seminar'&&x.state==='08:15'));
assert(rows.some(x=>x.note==='hello'&&x.start===from&&x.end===until));
assert.equal(rowsFor(d,until,from,until).length,0);
assert(rowsFor(d,from,until,until,true).some(x=>x.title==='private-2'&&x.note==='private-1'));
assert(rowsFor(d,'2028-02-01',until,until).some(x=>x.rp===500000));
assert(rowsFor(d,'2028-01-01','2028-12-31',until).some(x=>x.title==='Tenang'));
for(const f of [excel,word,pdf]){
 const data=Buffer.from(await f({from,until,rows}).arrayBuffer());
 assert(data.length>1000);
 assert.equal(data.slice(0,2).toString(),f===pdf?'%P':'PK');
}
for(const color of ['#FFFFFF','#000000','#FFEE21','#BB44AA']){
 const style=customStyle(color,false),numbers=style['--accent'].slice(1).match(/../g).map(c=>parseInt(c,16)/255);
 const lum=numbers.map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
 assert(1.05/(.05+lum[0]*.2126+lum[1]*.7152+lum[2]*.0722)>=4.5)
}
assert.equal(customStyle('invalid',true),undefined);
console.log('PASS date range, leap years, moments, private journal, calendar periods, office/PDF documents and theme contrast');
