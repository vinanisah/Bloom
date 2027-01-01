"use strict";
const Core = (() => {
  const moods = ['Senang','Tenang','Biasa','Sedih','Kesal','Lelah'];
  const prayers = ['Subuh','Zuhur','Asar','Magrib','Isya'];
  const fasts = ['Ramadan','Sunah','Qada','Nazar','Lainnya','Tidak puasa','Berhalangan'];
  const pad = n => String(n).padStart(2,'0');
  const now = () => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  };
  // Tanggal kalender memakai tengah hari UTC agar perubahan jam tidak menggeser hari.
  const date = d => new Date(d+'T12:00:00Z');
  const key = d => d.toISOString().slice(0,10);
  const add = (d,n) => key(new Date(+date(d)+n*864e5));
  const diff = (a,b) => Math.round((date(b)-date(a))/864e5);
  const month = d => d.slice(0,7)+'-01';
  function shift(d,n) {
    let t = date(month(d));
    t.setUTCMonth(t.getUTCMonth()+n);
    return key(t);
  }
  const valid = d => typeof d==='string' && /^\d{4}-\d\d-\d\d$/.test(d) &&
    d>='1900-01-01' && d<='2200-12-31' && !isNaN(date(d)) && key(date(d))===d;
  const format = (d,opts={day:'numeric',month:'long',year:'numeric'}) =>
    date(d).toLocaleDateString('id-ID',{...opts,timeZone:'UTC'});
  const full = d => format(d,{weekday:'long',year:'numeric',month:'long',day:'numeric'});
  const short = d => format(d,{day:'numeric',month:'short'});
  const monthLabel = d => format(d,{month:'long',year:'numeric'});
  const range = (a,b) => !b ? format(a)+' – sekarang' : a===b ? format(a) :
    (a.slice(0,4)===b.slice(0,4) ? short(a) : format(a))+' – '+format(b);
  const initial = () => ({version:1, profile:{name:'',cycle:28,length:5},qada:null,periods:[],days:{}});
  const current = (s,d,today) => s.periods.find(p=>p.start<=d && (p.end||today)>=d);
  const overlap = (a,b) => a.start <= (b.end||'9999') && b.start <= (a.end||'9999');
  function forecast(s) {
    const last = s.periods.at(-1);
    if(!last) return null;
    const start = add(last.start,s.profile.cycle);
    if (last.end && start<=last.end) return null;
    return {start, end:add(start,s.profile.length-1)};
  }
  function calendar(m) {
    const start = month(m);
    const offset = (date(start).getUTCDay()+6)%7;
    const length = diff(start,shift(m,1));
    return Array.from({length:Math.ceil((length+offset)/7)*7},(_,i)=>add(start,i-offset));
  }
  // Satu entri per tanggal. Tidak menyimpan saldo terpisah yang bisa terpotong dua kali.
  function qadaBalance(s,today,plan=s.qada,edit=null){
    const from=plan?.from||'';
    const dates=Object.keys(s.days).filter(d=>d>=from && d<=today && d!==edit?.date && s.days[d].puasa?.kind==='Qada');
    if(edit && edit.date>=from && edit.date<=today && edit.kind==='Qada')dates.push(edit.date);
    dates.sort().reverse();
    const paid=dates.length;
    return {total:plan?.total??null,from,paid,dates,left:plan?Math.max(0,plan.total-paid):null};
  }
  function stats(s,m,today) {
    const start = month(m), next = shift(m,1);
    const days = Object.entries(s.days).filter(([d])=>d>=start&&d<next).map(x=>x[1]);
    const periodDays = calendar(m).filter(d=>d>=start&&d<next&&current(s,d,today)).length;
    const count = f => days.filter(f).length;
    return {total:days.length,periodDays, moods:moods.map(v=>count(x=>x.mood===v)),
      prayers:prayers.map(v=>count(x=>x.salat?.done.includes(v))),
      fasting:fasts.slice(0,5).map(v=>count(x=>x.puasa?.kind===v)),
      dreams:count(x=>!!x.mimpi?.story),activities:count(x=>!!x.aktivitas),
      exempt:count(x=>x.salat?.excused)};
  }

  // Hanya ambil bidang yang dikenal dari file cadangan.
  function parseBackup(data) {
    const s=initial();
    const check = value=>{if(!value)throw new Error('Berkas bukan cadangan Rona yang valid.')};
    const str = (x,n=20000)=>{check(typeof x==='string' && x.length<=n);return x};
    const obj = x=>!!x && typeof x==='object' && !Array.isArray(x);
    check(obj(data)&&data.version===1 && obj(data.profile) && obj(data.days) && Array.isArray(data.periods));
    const {name,cycle,length}=data.profile;
    check((name==='' || str(name,28).trim()) && Number.isInteger(cycle) && cycle>=2 && cycle<=365 &&
      Number.isInteger(length) && length>0 && length<cycle);
    s.profile={name,cycle,length};
    // Cadangan versi awal Rona belum memiliki pengaturan utang.
    if(data.qada!=null){
      const {total,from}=data.qada;
      check(Number.isSafeInteger(total) && total>=0 && total<=9999 && (from==='' || valid(from)));
      s.qada={total,from};
    }
    for(const p of data.periods) {
      check(obj(p) && valid(p.start) && (p.end===null || (valid(p.end)&&p.end>=p.start)));
      s.periods.push({start:p.start,end:p.end,note:str(p.note)});
    }
    s.periods.sort((a,b)=>a.start.localeCompare(b.start));
    for(let i=1;i<s.periods.length;i++)check(!overlap(s.periods[i-1],s.periods[i]));
    for (const [d,v] of Object.entries(data.days)) {
      check(valid(d) && obj(v));
      const day={};
      if (v.mood) {check(moods.includes(v.mood));day.mood=v.mood}
      if (v.aktivitas) {
        let {items,note}=v.aktivitas;
        check(Array.isArray(items));
        day.aktivitas={items:items.map(a=>{
          check(a && /^(?:([01]\d|2[0-3]):[0-5]\d)?$/.test(str(a.time,5)) && str(a.text,300).trim());
          return {time:a.time,text:a.text}
        }),note:str(note)};
      }
      if (v.mimpi) {
        let {story,hours}=v.mimpi;
        check(hours===null || (Number.isFinite(hours)&&hours>=0&&hours<=24));
        day.mimpi={story:str(story),hours};
      }
      if (v.salat) {
        let {done,excused,note}=v.salat;
        check(Array.isArray(done)&&done.every(a=>prayers.includes(a)) && typeof excused==='boolean');
        day.salat={done:[...new Set(done)],excused,note:str(note)};
      }
      if (v.puasa) {
        let {kind,note}=v.puasa;
        check(!kind||fasts.includes(kind));
        day.puasa={kind:str(kind,30),note:str(note)};
      }
      if(Object.keys(day).length)s.days[d]=day;
    }
    return s;
  }
  return {moods,prayers,fasts,pad,now,date,key,add,diff,month,shift,valid,format,full,short,monthLabel,
    range,initial,current,overlap,forecast,calendar,stats,qadaBalance,parseBackup};
})();
export {Core};
