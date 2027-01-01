import {topics,rangeName,summary,type Report} from './report-data';
import {faces} from './report-fonts';

const hex=(i:number)=>i.toString(16).padStart(4,'0');
const n=(x:number)=>String(+x.toFixed(2));
const utf=(s:string)=>s.split('').map(c=>hex(c.charCodeAt(0))).join('');
const bytes=(data:string)=>Uint8Array.from(atob(data),x=>x.charCodeAt(0));
const rgb=(c:string)=>[0,2,4].map(i=>n(parseInt(c.slice(i,i+2),16)/255)).join(' ');
// A4 with embedded Nunito, a Unicode character map and explicit page breaks.
export function pdf(r:Report){
 const encoder=new TextEncoder(),objects:Blob[]=[new Blob(),new Blob()];
 const obj=(v:string|Blob)=>objects.push(typeof v==='string'?new Blob([v]):v);
 function stream(data:string|Uint8Array<ArrayBuffer>,meta=''){
  const b=typeof data==='string'?encoder.encode(data):data;
  return obj(new Blob(['<< '+meta+' /Length '+b.length+' >>\nstream\n',b,'\nendstream']))
 }
 const used=[new Map<number,number>(),new Map<number,number>()],pages:{text:string,images:string[]}[]=[];
 const ids=[obj(''),obj('')];
 let out='',y=0,images:string[]=[];
 const ink='392B4D',rose='A04E7B',plum='704788',muted='6F627C';
 const rect=(x:number,top:number,w:number,h:number,c:string)=>{out+=rgb(c)+' rg '+n(x)+' '+n(842-top-h)+' '+n(w)+' '+n(h)+' re f\n'};
 const measure=(s:string,size:number,b:number)=>Array.from(s).reduce((width,ch)=>width+(faces[b].map[ch.codePointAt(0)!]?.[1]??1100)*size/1000,0);
 function line(s:string,x:number,baseline:number,size:number,b:number,c:string){
  if(!s)return;
  // Use the browser's own fallback font for a line with symbols outside Nunito.
  const unsupported=Array.from(s).some(ch=>!faces[b].map[ch.codePointAt(0)!]);
  if(unsupported&&typeof document!=='undefined'){
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
   if(ctx){
    const font=(b?'bold ':'')+size*3+'px Nunito, sans-serif';
    ctx.font=font;
    canvas.width=Math.ceil(ctx.measureText(s).width)+8;canvas.height=Math.ceil(size*4.6);
    ctx.font=font;ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#'+c;ctx.fillText(s,1,size*3.35);
    const image=stream(bytes(canvas.toDataURL('image/jpeg',.96).split(',')[1]),'/Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode');
    const key='Im'+image;images.push('/'+key+' '+image+' 0 R');
    out+='/Span << /ActualText <feff'+utf(s)+'> >> BDC q '+n(Math.min(547-x,canvas.width/3))+' 0 0 '+n(canvas.height/3)+' '+x+' '+n(842-baseline+size*3.35/3-canvas.height/3)+' cm /'+key+' Do Q EMC\n';return
   }
  }
  let glyphs='';
  for(const char of s){
   const point=char.codePointAt(0)!,gid=(faces[b].map[point]||faces[b].map[63])[0];
   used[b].set(gid,faces[b].map[point]?point:63);glyphs+=hex(gid)
  }
  out+='BT /F'+b+' '+size+' Tf '+rgb(c)+' rg 1 0 0 1 '+x+' '+n(842-baseline)+' Tm <'+glyphs+'> Tj ET\n'
 }
 const wrap=(s:string,size:number,b:number)=>{
  const lines:string[]=[];
  for(const part of s.replace(/\t/g,'    ').split('\n')){
   let arr:string[]=[],length=0,space=-1;
   for(const char of part){
    const w=measure(char,size,b);
    if(length+w>480){
     const cut=space>=0?space+1:arr.length;
     lines.push(arr.slice(0,cut).join('').trimEnd());
     arr=arr.slice(cut);length=measure(arr.join(''),size,b);space=-1
    }
    if(char===' ')space=arr.length;
    arr.push(char);length+=w
   }
   lines.push(arr.join(''))
  }
  return lines
 };
 const span=rangeName(r.from,r.until);
 function start(){
  out='';images=[];rect(0,0,595,6,'A379BA');rect(44,33,5,32,'E3B0CF');
  line('Bloom',60,58,24,1,plum);
  line('CATATAN  PRIBADI',430,51,10,1,rose);
  line(span,46,91,15,1,ink);
  line(r.rows.length+' catatan   /   '+new Set(r.rows.map(x=>x.topic)).size+' bagian',397,91,10,1,muted);
  y=114
 }
 function finish(){pages.push({text:out,images});if(pages.length>1800)throw Error('range')}
 function more(){finish();start()}
 start();
 for(const item of r.rows){
  const caption=item.period+'   /   '+topics[item.topic]+'   /   '+item.kind;
  const content:{text:string,size:number,b:number,c:string,step:number}[]=[];
  function block(text:string,size:number,b:number,c:string,step:number){
   if(text)for(const t of wrap(text,size,b))content.push({text:t,size,b,c,step})
  }
  block(item.title,13,1,ink,18);block(summary(item),10.5,1,rose,15);block(item.note,11,0,'40384C',15.5);
  const height=content.reduce((sum,v)=>sum+v.step,40);
  if(y+Math.min(height,130)>784)more();
  function tag(continued=false){
   rect(44,y,507,21,'F5EFF9');rect(44,y,3,21,'C296C5');
   line(caption+(continued?'   /   Lanjutan':''),55,y+14.5,9.4,1,plum);y+=27
  }
  tag();
  for(const l of content){
   if(y+l.step>784){more();tag(true)}
   line(l.text,56,y+l.size,l.size,l.b,l.c);y+=l.step
  }
  y+=13
 }
 finish();
 for(const [b,f] of faces.entries()){
  const binary=bytes(f.ttf),ttf=stream(binary,'/Length1 '+binary.length);
  const descriptor=obj('<< /Type /FontDescriptor /FontName /'+f.name+' /Flags 32 /FontBBox ['+f.box.join(' ')+'] /Ascent '+f.ascent+' /Descent '+f.descent+' /ItalicAngle 0 /CapHeight 710 /StemV '+(b?120:80)+' /FontFile2 '+ttf+' 0 R >>');
  // Page numbers and the footer use these glyphs too.
  for(const ch of 'Bloom   /   Pribadi0123456789'){
   const code=ch.codePointAt(0)!;used[b].set(f.map[code][0],code)
  }
  const map=Array.from(used[b]).sort((a,b)=>a[0]-b[0]),widths=map.map(([g,k])=>g+' ['+f.map[k][1]+']').join(' ');
  const cid=obj('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /'+f.name+' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+descriptor+' 0 R /CIDToGIDMap /Identity /W ['+widths+'] >>');
  let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /Bloom'+b+' def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n';
  for(let j=0;j<map.length;j+=80){
   const slice=map.slice(j,j+80);
   cmap+=slice.length+' beginbfchar\n'+slice.map(([g,k])=>'<'+hex(g)+'> <'+utf(String.fromCodePoint(k))+'>').join('\n')+'\nendbfchar\n'
  }
  const to=stream(cmap+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend');
  objects[ids[b]-1]=new Blob(['<< /Type /Font /Subtype /Type0 /BaseFont /'+f.name+' /Encoding /Identity-H /DescendantFonts ['+cid+' 0 R] /ToUnicode '+to+' 0 R >>'])
 }
 const pagesList=pages.map((p,i)=>{
  out=p.text;rect(44,796,507,1,'E3D9E9');line('Bloom   /   Pribadi',45,816,9.5,1,muted);line((i+1)+' / '+pages.length,491,816,9.5,1,muted);
  const contents=stream(out);
  return obj('<< /Type /Page /MediaBox [0 0 595 842] /Parent 2 0 R /Resources << /Font << /F0 '+ids[0]+' 0 R /F1 '+ids[1]+' 0 R >> /XObject << '+p.images.join(' ')+' >> >> /Contents '+contents+' 0 R >>')
 });
 objects[0]=new Blob(['<< /Type /Catalog /Pages 2 0 R /Lang (id-ID) >>']);
 objects[1]=new Blob(['<< /Type /Pages /Count '+pages.length+' /Kids ['+pagesList.map(id=>id+' 0 R').join(' ')+'] >>']);
 const parts=[new Blob(['%PDF-1.7\n%âãÏÓ\n'])];
 let offset=parts[0].size,xref='xref\n0 '+(objects.length+1)+'\n0000000000 65535 f \n';
 objects.forEach((object,i)=>{
  xref+=String(offset).padStart(10,'0')+' 00000 n \n';
  const blob=new Blob([String(i+1)+' 0 obj\n',object,'\nendobj\n']);parts.push(blob);offset+=blob.size
 });
 return new Blob([...parts,xref+'trailer\n<< /Size '+(objects.length+1)+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'],{type:'application/pdf'})
}
