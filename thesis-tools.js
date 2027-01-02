// Bloom: timeline proyek dan dokumentasi bimbingan. Tidak mengubah catatan harian.
export const phaseColors=["#D886A6","#C39ADE","#83A8D9","#76B9AB","#E8B77E","#A8B87E"];
const DAY=86400000;
export function dayNumber(s){
 if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(s))return NaN;
 const n=Date.parse(s+"T00:00:00Z");
 return Number.isFinite(n)&&new Date(n).toISOString().slice(0,10)===s?n/DAY:NaN;
}
export const dateAt=n=>new Date(n*DAY).toISOString().slice(0,10);
export function phaseDuration(start,end){const a=dayNumber(start),b=dayNumber(end);return Number.isFinite(a)&&Number.isFinite(b)&&b>=a?b-a+1:0}
export const safeColor=c=>typeof c==="string"&&/^#[0-9a-fA-F]{6}$/.test(c)?c:phaseColors[0];
export function makePhases(project,today){
 const spans=[14,35,21,28,35,21];
 let cursor=dayNumber(today);
 if(!Number.isFinite(cursor))return [];
 return (project.groups||[]).map((title,i)=>{
  const length=project.id==="petasa"?(spans[i]||14):14;
  const start=dateAt(cursor),end=dateAt(cursor+length-1);cursor+=length;
  return {title,project:project.id,start,end,color:phaseColors[i%phaseColors.length],note:"",added:Date.now()+i};
 });
}
export function phaseBounds(items){
 const valid=items.filter(x=>phaseDuration(x.start,x.end)>0);
 if(!valid.length)return null;
 const first=Math.min(...valid.map(x=>dayNumber(x.start))),last=Math.max(...valid.map(x=>dayNumber(x.end)));
 return {first,last,total:last-first+1,valid};
}
function monthsBetween(first,last){
 const d=new Date(first*DAY);d.setUTCDate(1);
 const list=[];
 let n=d.getTime()/DAY,step=0;
 while(n<=last&&step<3612){
  const next=new Date(n*DAY);next.setUTCMonth(next.getUTCMonth()+1);
  const end=next.getTime()/DAY;
  list.push({start:Math.max(n,first),end:Math.min(end,last+1),label:new Date(n*DAY).toLocaleDateString("id-ID",{month:"short",year:"2-digit",timeZone:"UTC"})});
  n=end;step++;
 }
 return list;
}
function formatRange(x,fmt){return fmt(x.start)+" – "+fmt(x.end)}
function statusFor(x,today){return today<x.start?"Akan datang":today>x.end?"Lewat jadwal":"Sedang berjalan"}
export function ThesisTimeline({ui,Editor,rows,uid,fmt,...p}){
 const h=ui.jsx,hs=ui.jsxs,{d,project,today,day,apply,tell}=p;
 const entries=rows(d,"thesisphase").filter(x=>x.project===project.id);
 const sorted=[...entries].sort((a,b)=>String(a.start).localeCompare(String(b.start))||String(a.title).localeCompare(String(b.title)));
 const b=phaseBounds(sorted);
 const seed=()=>{
  if(entries.length)return;
  const phases=makePhases(project,today);
  if(!phases.length)return;
  apply(Object.fromEntries(phases.map(x=>["thesisphase:"+uid(),x])));
  tell("Contoh timeline ditambahkan. Sesuaikan tanggal dengan jadwalmu.");
 };
 const fields=[["title","Nama tahap / siklus","text",true],["start","Tanggal mulai","date",true],["end","Tanggal selesai","date",true],["color","Warna tahap","color",true],["note","Catatan target (opsional)","area"]];
 const validate=v=>{
  if(!phaseDuration(v.start,v.end))throw Error("Tanggal selesai tidak boleh sebelum tanggal mulai.");
  if(!/^#[0-9a-fA-F]{6}$/.test(v.color))throw Error("Pilih warna tahap yang valid.");
 };
 const intro=h("p",{className:"hint",children:"Susun rencana tahap tesis, ubah tanggal dan warna sesukamu. Durasi dihitung inklusif (termasuk hari mulai dan selesai). Ini rencana pribadi, bukan tanggal resmi kampus."});
 let chart=null;
 if(b){
  const segments=monthsBetween(b.first,b.last);
  const now=dayNumber(today);
  const trackWidth=Math.max(490,Math.min(4800,segments.length*90));
  const inRange=now>=b.first&&now<=b.last;
  const nowLine=inRange?h("span",{className:"thesisToday",style:{left:(now-b.first+.5)/b.total*100+"%"},title:"Hari ini: "+fmt(today)}):null;
  chart=hs("div",{className:"thesisTimeline",children:[
   hs("div",{className:"line wrap",children:[h("b",{children:"Rentang rencana: "+b.total+" hari"}),h("small",{children:fmt(dateAt(b.first))+" – "+fmt(dateAt(b.last))})]}),
   h("div",{className:"thesisTimelineScroll",role:"region","aria-label":"Grafik timeline tesis, geser untuk melihat semua bulan",tabIndex:0,children:
    hs("div",{className:"thesisGantt",style:{minWidth:(trackWidth+180)+"px"},children:[
     hs("div",{className:"thesisGanttRow",children:[h("strong",{className:"thesisPhaseName",children:"Tahap / siklus"}),h("div",{className:"thesisMonthAxis",children:segments.map((m,i)=>h("span",{style:{width:(m.end-m.start)/b.total*100+"%"},title:m.label,children:m.label},i))})]}),
     ...b.valid.map(x=>hs("div",{className:"thesisGanttRow",children:[
      hs("div",{className:"thesisPhaseName",children:[h("b",{children:x.title}),h("small",{children:phaseDuration(x.start,x.end)+" hari"})]}),
      hs("div",{className:"thesisPhaseTrack",children:[
       ...segments.slice(1).map((m,i)=>h("span",{className:"thesisMonthLine",style:{left:(m.start-b.first)/b.total*100+"%"}},i)),
       h("span",{className:"thesisPhaseBar",style:{left:(dayNumber(x.start)-b.first)/b.total*100+"%",width:phaseDuration(x.start,x.end)/b.total*100+"%",background:safeColor(x.color)},title:x.title+" · "+formatRange(x,fmt)+" · "+phaseDuration(x.start,x.end)+" hari","aria-label":x.title+" "+phaseDuration(x.start,x.end)+" hari"}),
       nowLine
      ]})
     ]},x.key))
    ]})
   }),
   h("small",{className:"hint",children:inRange?"Garis putus-putus menandai hari ini. Panjang bar sesuai durasi; tahap boleh bertumpuk.":"Panjang bar sesuai durasi; tahap boleh bertumpuk."})
  ]});
 }
 return h(Editor,{...p,group:"thesisphase",title:"Timeline tesis",existing:sorted,search:true,addText:"Tambah tahap",init:{project:project.id,start:day||today,end:day||today,color:phaseColors[entries.length%phaseColors.length]},fields,validate,sort:(a,b)=>a.start.localeCompare(b.start),custom:x=>hs("div",{className:"thesisPhaseInfo",children:[h("span",{className:"thesisColorDot",style:{background:safeColor(x.color)}}),h("small",{children:formatRange(x,fmt)+" · "+phaseDuration(x.start,x.end)+" hari · "+statusFor(x,today)})]}),action:(x,u,open)=>h("button",{type:"button",className:"link",onClick:open,children:"Atur tanggal & warna"}),empty:"Belum ada tahap timeline. Tambahkan sendiri atau mulai dari contoh.",children:hs("div",{className:"stack",children:[intro,!entries.length&&h("button",{type:"button",className:"btn light",onClick:seed,children:"Isi contoh "+(project.groups||[]).length+" tahap"}),chart]})});
}
export function GuidancePhotos({ui,Editor,rows,fmt,...p}){
 const h=ui.jsx,{d,project,day,today,go}=p;
 const existing=rows(d,"guidancephoto").filter(x=>x.project===project.id).sort((a,b)=>String(b.date).localeCompare(String(a.date))||(b.added||0)-(a.added||0));
 return h(Editor,{...p,group:"guidancephoto",existing,title:"Foto & dokumentasi bimbingan",search:true,addText:"Tambah foto",init:{project:project.id,date:day||today},fields:[["title","Judul foto / revisi","text",true],["date","Tanggal bimbingan","date",true],["note","Keterangan (opsional)","area"],["photo","Foto bimbingan","file",true]],sort:(a,b)=>b.date.localeCompare(a.date)||(b.added||0)-(a.added||0),custom:x=>h("small",{children:fmt(x.date)}),action:(x,u,open)=>h("div",{className:"row wrap",children:[h("button",{type:"button",className:"link",onClick:open,children:"Lihat foto"}),h("button",{type:"button",className:"link",onClick:()=>go(12,x.date),children:"Ke tanggal bimbingan"})]}),empty:"Belum ada foto bimbingan. Simpan satu foto per entri agar mudah dicari.",children:h("p",{className:"hint",children:"Lampirkan screenshot chat atau coretan revisi dosen. Semua foto proyek ini dapat dicari menurut judul, tanggal, dan keterangan. Catatan teks per tanggal di atas tidak diubah."})});
}
