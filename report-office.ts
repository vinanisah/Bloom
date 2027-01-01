import {topics,rangeName,summary,type Report} from './report-data';
const enc=new TextEncoder();
function xml(raw:string){
 return String(raw).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')
}
// Portable ZIP "store" container. No external services, executable code or macros.
const checks=Uint32Array.from({length:256},(_,i)=>{
 let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0
});
function zip(files:Record<string,string>,mime:string){
 const parts:BlobPart[]=[],directory:BlobPart[]=[];
 let offset=0,length=0;
 const header=(n:number)=>new DataView(new ArrayBuffer(n));
 const short=(v:DataView,i:number,x:number)=>v.setUint16(i,x,true);
 const long=(v:DataView,i:number,x:number)=>v.setUint32(i,x,true);
 const entries=Object.entries(files);
 for(const [name,text] of entries){
  const file=enc.encode(text),path=enc.encode(name);
  let crc=0xffffffff;for(const b of file)crc=(crc>>>8)^checks[(crc^b)&255];
  const a=header(30),b=header(46);
  long(a,0,0x04034b50);short(a,4,20);short(a,6,0x800);short(a,12,0x21);
  long(a,14,~crc);long(a,18,file.length);long(a,22,file.length);short(a,26,path.length);
  long(b,0,0x02014b50);short(b,4,20);
  new Uint8Array(b.buffer).set(new Uint8Array(a.buffer,4),6);long(b,42,offset);
  parts.push(a.buffer as ArrayBuffer,path,file);directory.push(b.buffer as ArrayBuffer,path);
  offset+=30+path.length+file.length;length+=46+path.length
 }
 const end=header(22);long(end,0,0x06054b50);short(end,8,entries.length);short(end,10,entries.length);long(end,12,length);long(end,16,offset);
 return new Blob([...parts,...directory,end.buffer as ArrayBuffer],{type:mime})
}
const decl='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const ns='http://schemas.openxmlformats.org/',oc='application/vnd.openxmlformats-officedocument.';
const rel=ns+'officeDocument/2006/relationships';
function links(...pairs:string[][]){
 return decl+'<Relationships xmlns="'+ns+'package/2006/relationships">'+pairs.map(([t,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+t+'" Target="'+path+'"/>').join('')+'</Relationships>'
}
function types(...pairs:string[][]){
 return decl+'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+pairs.map(([p,t])=>'<Override PartName="/'+p+'" ContentType="'+oc+t+'+xml"/>').join('')+'</Types>'
}
function fragments(text:string,n:number){
 const out:string[]=[];
 for(let i=0;i<text.length;){
  let j=Math.min(text.length,i+n);
  if(j<text.length){const space=text.lastIndexOf(' ',j-1);if(space>i+n*.6)j=space+1;if(/[\uD800-\uDBFF]/.test(text[j-1]))j--}
  out.push(text.slice(i,j));i=j
 }
 return out.length?out:['']
}
export function excel(r:Report){
 const xl=ns+'spreadsheetml/2006/main',m='spreadsheetml.';
 const text=(v:any)=>xml(v).replace(/_x([0-9a-fA-F]{4})_/g,'_x005F_x$1_');
 const sheet:string[]=[];
 function row(cells:(string|number)[],height:number,styles:number[]){
  const n=sheet.length+1;
  sheet.push('<row r="'+n+'" ht="'+height+'" customHeight="1">'+cells.map((v,j)=>{
    const cell='<c r="'+String.fromCharCode(j+65)+n+'" s="'+styles[j%styles.length]+'"';
    // Store text as inline strings even when the first character is an equals sign.
    return typeof v==='number'?cell+' t="n"><v>'+v+'</v></c>':cell+' t="inlineStr"><is><t xml:space="preserve">'+text(v)+'</t></is></c>'
  }).join('')+'</row>')
 }
 row(['Bloom     /     Catatan pribadi'],34,[1]);
 row([rangeName(r.from,r.until)+'     •     '+r.rows.length+' catatan'],24,[2]);
 row(['Periode','Bagian','Jenis','Judul','Status / detail','Jumlah (Rp)','Catatan'],26,[3]);
 const widths=[24,26,23,37,32,20,63];
 r.rows.forEach((x,i)=>{
  const cells=[x.period,topics[x.topic],x.kind,x.title,x.state,x.rp??'',x.note];
  const pieces=cells.map((v,j)=>typeof v==='number'?[v]:v.split('\n').flatMap((line,idx,a)=>fragments(line+(idx<a.length-1?'\n':''),Math.floor(widths[j]*.76))));
  const rows=Math.ceil(Math.max(...pieces.map(p=>p.length))/11);
  for(let part=0;part<rows;part++){
   const values=pieces.map((p,j)=>j===5&&!part?cells[j]:p.slice(part*11,part*11+11).join(''));
   if(part){values[0]=x.period;values[1]=topics[x.topic];values[2]='Lanjutan';values[5]=''}
   const h=Math.max(1,...pieces.map(p=>Math.min(p.length-part*11,11)));
   row(values,14+18*h,[4+i%2,4+i%2,4+i%2,4+i%2,4+i%2,6+i%2,4+i%2])
  }
 });
 const fonts=[['36334C',11,0],['FFFFFF',16,1],['73588C',11,1],['FFFFFF',11,1]];
 const fills=['','', '654681','F4EDFA','9571B6','FFFFFF','FAF6FD'];
 const styles=decl+'<styleSheet xmlns="'+xl+'"><fonts count="4">'+fonts.map(([c,s,b])=>'<font>'+(b?'<b/>':'')+'<sz val="'+s+'"/><color rgb="FF'+c+'"/><name val="Calibri"/></font>').join('')+
 '</fonts><fills count="7">'+fills.map((x,i)=>'<fill><patternFill patternType="'+(i===0?'none':i===1?'gray125':'solid')+'">'+(x?'<fgColor rgb="FF'+x+'"/><bgColor indexed="64"/>':'')+'</patternFill></fill>').join('')+
 '</fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">'+[0,2,3,4,5,6,5,6].map((id,i)=>'<xf numFmtId="'+(i>=6?3:0)+'" fontId="'+(i<4?i:0)+'" fillId="'+id+'" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1" applyNumberFormat="1"><alignment vertical="'+(i<4?'center':'top')+'" wrapText="1" indent="1"/></xf>').join('')+
 '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
 const data=decl+'<worksheet xmlns="'+xl+'"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+widths.map((v,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+v+'" customWidth="1"/>').join('')+'</cols><sheetData>'+sheet.join('')+'</sheetData><autoFilter ref="A3:G'+sheet.length+'"/><mergeCells count="2"><mergeCell ref="A1:G1"/><mergeCell ref="A2:G2"/></mergeCells><printOptions horizontalCentered="1"/><pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
 return zip({
  '[Content_Types].xml':types(['xl/workbook.xml',m+'sheet.main'],['xl/worksheets/sheet1.xml',m+'worksheet'],['xl/styles.xml',m+'styles']),
  '_rels/.rels':links(['officeDocument','xl/workbook.xml']),
  'xl/workbook.xml':decl+'<workbook xmlns="'+xl+'" xmlns:r="'+rel+'"><sheets><sheet name="Catatan" sheetId="1" r:id="rId1"/></sheets></workbook>',
  'xl/_rels/workbook.xml.rels':links(['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']),
  'xl/styles.xml':styles,'xl/worksheets/sheet1.xml':data
 },oc+m+'sheet')
}
export function word(r:Report){
 const w=ns+'wordprocessingml/2006/main',out:string[]=[];
 function p(s:string,size:number,color:string,bold=false,before=0,after=60,keep=false,rule=false){
  const runs=s.split('\n').map(line=>'<w:t xml:space="preserve">'+xml(line)+'</w:t>').join('<w:br/>');
  out.push('<w:p><w:pPr>'+(keep?'<w:keepNext/>':'')+(rule?'<w:pBdr><w:top w:val="single" w:sz="7" w:space="7" w:color="E9DFF0"/></w:pBdr>':'')+'<w:spacing w:before="'+before+'" w:after="'+after+'" w:line="300" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>'+(bold?'<w:b/>':'')+'<w:color w:val="'+color+'"/><w:sz w:val="'+size+'"/></w:rPr>'+runs+'</w:r></w:p>')
 }
 p('B L O O M      /      CATATAN PRIBADI',22,'9D6089',true,0,120,true);
 p(rangeName(r.from,r.until),40,'503761',true,0,80,true);
 p(r.rows.length+' catatan   ·   '+new Set(r.rows.map(x=>x.topic)).size+' bagian',22,'776783',false,0,160);
 for(const x of r.rows){
  p(x.period+'   /   '+topics[x.topic]+'   /   '+x.kind,19,'895590',true,260,45,true,true);
  p(x.title,26,'362847',true,0,56,!!(summary(x)||x.note));
  if(summary(x))p(summary(x),21,'805775',false,0,60,!!x.note);
  if(x.note)p(x.note,22,'393446',false,0,90)
 }
 const main=decl+'<w:document xmlns:w="'+w+'" xmlns:r="'+rel+'"><w:body>'+out.join('')+'<w:sectPr><w:footerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:right="1150" w:bottom="1370" w:left="1150" w:header="550" w:footer="700" w:gutter="0"/></w:sectPr></w:body></w:document>';
 return zip({
  '[Content_Types].xml':types(['word/document.xml','wordprocessingml.document.main'],['word/footer1.xml','wordprocessingml.footer']),
  '_rels/.rels':links(['officeDocument','word/document.xml']),
  'word/document.xml':main,
  'word/_rels/document.xml.rels':links(['footer','footer1.xml']),
  'word/footer1.xml':decl+'<w:ftr xmlns:w="'+w+'"><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:color w:val="895590"/></w:rPr><w:t xml:space="preserve">Bloom    /    </w:t></w:r><w:fldSimple w:instr="PAGE"/></w:p></w:ftr>'
 },oc+'wordprocessingml.document')
}
