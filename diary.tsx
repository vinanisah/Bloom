"use client";
import {ReactNode,useRef,useState,useEffect,FormEvent} from "react";
import {BookHeart,CalendarDays,CalendarHeart,Check,ChevronLeft,ChevronRight,Clock,CloudMoon,Droplets,Heart,History,LibraryBig,NotebookPen,PenLine,Plus,Search,Settings2,Sunrise,Trash2,Upload,X} from "lucide-react";
import {themeList,themesOf} from "./memories";
import {Core,cycleState,periodsWith,Period,fastBalance,fastingKind,dreamList,feelings,faces,journalRows,ronaImport} from "./diary-model";
import {fmt,from,move,uid,monthMove,prayers,dayKey} from "./model";
import type {Data} from "./store";
type Planner={d:Data,day:string,today:string,put:(k:string,v:any)=>void,go:(n:number,s?:string)=>void,tell:(t:string)=>void};
const small=(s:string)=>fmt(s,{day:"numeric",month:"short"});
const monthName=(s:string)=>fmt(s,{month:"long",year:"numeric"});
function Popup({title,close,children}:{title:string,close:()=>void,children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[]);
  return <dialog ref={ref} aria-label={title} onCancel={close}><div className="surface"><div className="line"><h2>{title}</h2><button aria-label="Tutup" className="icon" onClick={close}><X/></button></div>{children}</div></dialog>;
}
function MonthNav({s,jump}:{s:string,jump:(x:string)=>void}){
  return <div className="line monthnav"><button aria-label="Bulan sebelumnya" className="icon" onClick={()=>jump(monthMove(s,-1))}><ChevronLeft/></button><h2>{monthName(s)}</h2><button aria-label="Bulan berikutnya" className="icon" onClick={()=>jump(monthMove(s,1))}><ChevronRight/></button></div>
}
export function RonaPic({n}:{n:number}){return <img className="ronaPic" src={"./public/rona/journal-"+n+".webp"} alt=""/>}
export function CycleCard({d,day,today,go}:Planner){
  const state=cycleState(d),now=Core.current(state,day,today),next=Core.forecast(state);
  const last=state.periods.at(-1);
  return <section className="card cycleCard">
    <div className="line cardhead"><div className="row"><span className="symbol"><Droplets/></span><h2>Catatan haid</h2></div><button className="link" onClick={()=>go(14)}>Kalender haid <ChevronRight/></button></div>
    <strong>{now?"Haid hari ke-"+(Core.diff(now.start,day)+1):last?"Mulai terakhir · "+fmt(last.start):"Belum ada catatan haid"}</strong>
    <p className="hint">{next?"Perkiraan berikutnya · "+Core.range(next.start,next.end):"Catat tanggal mulai dan selesai untuk melihat riwayat siklusmu."}</p>
    <button className="btn light" onClick={()=>go(14)}>{now?"Lihat catatan":"Catat haid"}</button>
  </section>;
}
export function CyclePage({d,day,today,put,go,tell}:Planner){
  const state=cycleState(d),{periods,profile}=state;
  const per:Period|undefined=Core.current(state,day,today),last=periods.at(-1);
  const prediction=Core.forecast(state);
  const [editor,setEditor]=useState(""),[old,setOld]=useState<Period|null>(null);
  const [draft,write]=useState<Period>({start:today,end:null,note:""}),[error,fail]=useState("");
  const [original,remember]=useState("");
  const close=()=>setEditor("");
  const show=(mode:string,item?:Period)=>{
    const start=item?.start||(day>today?today:day);
    write({start,end:mode==="end"?today:item?item.end:start===today?null:start,note:item?.note||""});
    fail("");setOld(item||null);remember(JSON.stringify(state));setEditor(mode);
  };
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const data=new FormData(e.currentTarget);
    if(original!==JSON.stringify(state)){fail("Riwayat berubah di perangkat lain. Tutup dan buka kembali catatan ini.");return}
    try{
      if(editor==="config"){
        const cycle=Number(data.get("cycle")),length=Number(data.get("length"));
        if(length>=cycle){fail("Durasi haid harus lebih pendek dari siklus.");return}
        put("cycle:profile",{cycle,length});tell("Pengaturan siklus disimpan");
      }else if(editor==="remove"){
        put("cycle:periods",periods.filter(p=>p.start!==old?.start));tell("Periode dihapus");
      }else{
        put("cycle:periods",periodsWith(periods,draft,old?.start||"",today));
        go(14,editor==="end"?draft.end||today:draft.start);tell("Catatan haid disimpan");
      }
      close();
    }catch(err){fail((err as Error).message)}
  }
  const logged=new Set(journalRows(d,today).map(x=>x.day));
  const overlap=prediction&&(!last?.end&&prediction.start<=today);
  const forecast=overlap?null:prediction;
  return <>
    <section className="cycleBanner">
      <div><span>{per?"Haid hari ke-"+(Core.diff(per.start,day)+1):last&&!last.end?"Haid masih berlangsung":"Siklusku"}</span>
        <h2>{per?Core.range(per.start,per.end):last?"Mulai terakhir · "+fmt(last.start):"Kalender haid"}</h2>
        <p>{forecast?"Perkiraan berikutnya · "+Core.range(forecast.start,forecast.end):last?"Periksa tanggal terakhir dan pengaturan siklus.":"Catat hari pertama haid untuk melihat perkiraan berikutnya."}</p>
        <div className="row wrap">
          {last&&!last.end?<button className="btn" onClick={()=>show("end",last)}>Akhiri haid</button>:<button className="btn" onClick={()=>show("add")}><Plus/>Catat haid</button>}
          <button className="btn light" onClick={()=>show("config")}><Settings2/>Atur siklus</button>
        </div>
      </div>
    </section>
    <div className="grid bleedGrid">
      <section className="card">
        <MonthNav s={day} jump={s=>go(14,s)}/>
        <div className="periodGrid">{["Sen","Sel","Rab","Kam","Jum","Sab","Min"].map(x=><b key={x}>{x}</b>)}
          {Core.calendar(day).map((s:string)=>{
            const marked=Core.current(state,s,today),expected=!marked&&forecast&&s>=forecast.start&&s<=forecast.end!;
            return <button key={s} aria-label={fmt(s)+(marked?", haid":expected?", perkiraan haid":"")} aria-pressed={s===day}
              className={(s.slice(0,7)!==day.slice(0,7)?"dim ":"")+(marked?"bleed ":expected?"forecast ":"")+(s===today?"now ":"")+(s===day?"selected":"")} onClick={()=>go(14,s)}>
              {from(s).getDate()}{logged.has(s)&&<i/>}
            </button>
          })}
        </div>
        <div className="periodLegend"><span><i/>Haid</span><span><i/>Perkiraan</span><span><i/>Jurnal</span></div>
        <div className="cycleSelected"><strong>{fmt(day)}</strong><p>{per?("Hari ke-"+(Core.diff(per.start,day)+1)+(per.note?" · "+per.note:"")):day>today?"Tanggal mendatang":"Belum ada haid tercatat pada tanggal ini."}</p>
          {day<=today&&<button className="link" onClick={()=>show(per?"edit":"add",per)}><PenLine/>{per?"Edit periode":"Catat periode"}</button>}
          <button className="link" onClick={()=>go(0,day)}>Buka hari ini<ChevronRight/></button></div>
      </section>
      <section className="card">
        <div className="line cardhead"><div className="row"><span className="symbol"><History/></span><h2>Riwayat haid</h2></div><button className="link" onClick={()=>show("add")}><Plus/>Tambah</button></div>
        <div className="cycleSettings"><span>Siklus <b>{profile.cycle} hari</b></span><span>Durasi <b>{profile.length} hari</b></span></div>
        <div className="periodList">{[...periods].reverse().map(p=><button key={p.start} onClick={()=>show("edit",p)}>
          <div className="line"><b>{Core.range(p.start,p.end)}</b><PenLine/></div><small>{Core.diff(p.start,p.end||today)+1} hari{!p.end?" · Berlangsung":""}</small>{p.note&&<p>{p.note}</p>}
        </button>)}</div>
        {!periods.length&&<div className="empty"><RonaPic n={0}/>Belum ada periode tercatat.</div>}
        <p className="hint">Perkiraan dihitung dari awal haid terakhir dan pengaturan siklus. Tanggal sebenarnya bisa berbeda. Catatan haid tidak mengubah checklist ibadah.</p>
      </section>
    </div>
    {editor&&<Popup title={editor==="config"?"Pengaturan siklus":editor==="end"?"Akhiri haid":editor==="remove"?"Hapus periode?":old?"Edit haid":"Catat haid"} close={close}>
      <form className="stack" onSubmit={save}>
        {editor==="config"?<>
          <label>Panjang siklus (hari)<input required name="cycle" type="number" min={2} max={365} defaultValue={profile.cycle}/></label>
          <label>Lama haid (hari)<input required name="length" type="number" min={1} max={364} defaultValue={profile.length}/></label>
          <p className="hint">Hitung jarak dari hari pertama haid sampai sehari sebelum haid selanjutnya. Nilai awal dari Rona bisa kamu sesuaikan.</p>
        </>:editor==="remove"?<p>Hapus periode {Core.range(old!.start,old!.end)} beserta catatannya?</p>:<>
          <label>Hari pertama haid<input type="date" min="1900-01-01" max={today} required value={draft.start} onChange={e=>write({...draft,start:e.target.value,end:draft.end&&draft.end<e.target.value?e.target.value:draft.end})}/></label>
          {editor!=="end"&&<label className="toggleCheck"><input type="checkbox" checked={draft.end===null} onChange={e=>write({...draft,end:e.target.checked?null:today})}/>Masih berlangsung</label>}
          {draft.end!==null&&<label>Hari terakhir haid<input type="date" min={draft.start} max={today} required value={draft.end} onChange={e=>write({...draft,end:e.target.value})}/></label>}
          <label>Catatan haid (opsional)<textarea rows={4} maxLength={20000} value={draft.note} onChange={e=>write({...draft,note:e.target.value})} placeholder="Apa yang kamu rasakan selama haid?"/></label>
          {old&&<button type="button" className="link" onClick={()=>{fail("");setEditor("remove")}}><Trash2/>Hapus periode</button>}
        </>}
        {error&&<p role="alert">{error}</p>}
        <div className="row end"><button className="btn light" type="button" onClick={close}>Batal</button><button className="btn">{editor==="remove"?"Hapus":"Simpan"}</button></div>
      </form>
    </Popup>}
  </>
}

export function Dreams({d,day,today,put,go,tell}:Planner){
  const records=dreamList(d);const [topic,pick]=useState("");const themes=themesOf(d,records);
  const [search,query]=useState(""),[filter,setFilter]=useState("");
  const [active,setActive]=useState(""),[date,when]=useState(day),[remove,confirm]=useState(false);
  const found=records.filter(rec=>(!topic||themeList(d,rec).includes(topic))&&(!filter||rec.day.startsWith(filter))&&[rec.day,fmt(rec.day),rec.title,rec.story,d["dreamtags:"+rec.key.slice(6)]].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  const months=Array.from(new Set(records.map(r=>r.day.slice(0,7))));
  function show(key:string,s:string){when(s);confirm(false);setActive(key)}
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const form=new FormData(e.currentTarget),story=String(form.get("story")||"").trim();
    const k=active==="new"?"dream:"+date+(d["dream:"+date]?.trim()?":"+uid():""):active;
    const titleKey="dreamname:"+k.slice(6);
    if(remove){
      put(k,null);put(titleKey,null);put("dreamtags:"+k.slice(6),null);tell("Cerita dihapus");
    }else{
      if(!story){tell("Tulis mimpimu dulu.");return}
      put(k,story);put("dreamtags:"+k.slice(6),String(form.get("tags")||"").trim());put(titleKey,String(form.get("title")||"").trim());const hours=form.get("hours");
      if(hours!==null)put("health:"+date+":0",hours===""?"":Number(hours));
      tell("Cerita mimpi disimpan");query("");setFilter("");pick("");
    }
    setActive("");
  }
  return <>
    <div className="dreamBanner"><div><span>{records.length} cerita tersimpan</span><h2>Mimpi yang kuingat</h2><button className="btn" onClick={()=>show("new",day>today?today:day)}><Plus/>Tulis mimpi</button></div><RonaPic n={1}/></div>
    <section className="card themeMap"><div className="line wrap"><h2><CloudMoon/> Dream Map</h2>{topic&&<button className="link" onClick={()=>pick("")}>Semua mimpi</button>}</div>
    <p className="hint">{themes.length?"Pilih tema untuk melihat ceritanya. Setiap mimpi dihitung sekali per tema.":"Tambahkan tema saat menulis mimpi, misalnya keluarga atau kampus."} Tema juga dikenali dari kata di judul dan cerita.</p>
    <div className="row wrap">{themes.map(([t,n],i)=><button key={t} aria-pressed={t===topic} className={"cloudTag tint"+i%4} onClick={()=>{pick(topic===t?"":t);query("");setFilter("")}}>{t} <b>{n}</b></button>)}</div></section>
    <div className="row findDream"><label className="priority"><Search/><input aria-label="Cari mimpi" type="search" value={search} onChange={e=>query(e.target.value)} placeholder="Cari isi, judul, atau tanggal mimpi…"/></label>
      <select aria-label="Bulan mimpi" value={filter} onChange={e=>setFilter(e.target.value)}><option value="">Semua bulan</option>{months.map(m=><option key={m} value={m}>{monthName(m+"-01")}</option>)}</select></div>
    <div className="line"><h2>{filter||search||topic?"Hasil pencarian":"Daftar mimpi"}</h2><span className="count">{found.length} cerita</span></div>
    <div className="dreamArchive">
      {found.map(rec=><button className="card dreamEntry" key={rec.key} onClick={()=>show(rec.key,rec.day)}>
        <span className="line"><span className="row"><CloudMoon/>{fmt(rec.day,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</span><PenLine/></span>
        <b>{rec.title||rec.story.split("\n")[0].slice(0,70)+(rec.story.split("\n")[0].length>70?"…":"")}</b>
        {(rec.title||rec.story.length>70||rec.story.includes("\n"))&&<span className="dreamText">{rec.story}</span>}
        <small>{rec.hours!==""?<><Clock/>{rec.hours} jam tidur</>:"Baca & edit"}</small>
      </button>)}
    </div>
    {!found.length&&<div className="empty card"><RonaPic n={1}/>{records.length?"Tidak ada cerita yang cocok.":"Ceritakan mimpimu di beranda atau pilih Tulis mimpi."}</div>}
    {active&&<Popup title={remove?"Hapus mimpi?":active==="new"?"Tulis mimpi":"Cerita mimpiku"} close={()=>setActive("")}>
      <form className="stack" onSubmit={save}>
        {remove?<p>Hapus cerita ini dari jurnal dan beranda? Durasi tidur tetap tersimpan.</p>:<>
        {active==="new"?<label>Tanggal bangun tidur<input type="date" min="1900-01-01" max={today} required value={date} onChange={e=>when(e.target.value)}/></label>:<span className="count">{fmt(date)}</span>}
        <label>Judul (opsional)<input name="title" maxLength={120} defaultValue={d["dreamname:"+active.slice(6)]||""}/></label>
        <label>Tema (opsional)<input name="tags" maxLength={240} defaultValue={d["dreamtags:"+active.slice(6)]||""} placeholder="Keluarga, kampus, hujan…"/></label>
        <label>Cerita mimpi<textarea rows={8} name="story" maxLength={20000} required defaultValue={d[active]||""} placeholder="Tadi malam aku bermimpi…" onChange={e=>e.target.setCustomValidity(e.target.value.trim()?"":"Isi cerita mimpi.")}/></label>
        <label>Lama tidur (jam, opsional)<input key={date} type="number" name="hours" min="0" max="24" step="0.01" defaultValue={d["health:"+date+":0"]??""}/></label>
        {active!=="new"&&<button className="link" type="button" onClick={()=>confirm(true)}><Trash2/>Hapus cerita</button>}
        </>}
        <div className="row end"><button className="btn light" type="button" onClick={()=>setActive("")}>Batal</button><button className="btn">{remove?"Hapus":"Simpan"}</button></div>
      </form>
    </Popup>}
  </>
}

type PanelProps=Planner&{open:(mode:string,item?:string)=>void};
export function FastingCard({d,day,today,open}:PanelProps){
  const kind=fastingKind(d,day),balance=fastBalance(d,today);
  return <section className="card fastBox"><div className="line cardhead"><div className="row"><span className="symbol"><Sunrise/></span><h2>Puasa</h2></div><span className="count">{small(day)}</span></div>
    <button className="ronaRow" onClick={()=>open("fast")} disabled={day>today}><RonaPic n={3}/><span><strong>{kind||"Catat puasa"}</strong><small>{day>today?"Pilih hari ini atau sebelumnya":d["fastnote:"+day]||"Pilih jenis puasa dan tulis catatan"}</small></span><ChevronRight/></button>
    <button className="link" onClick={()=>open("fastplan")}>{balance.configured?"Utang Ramadan · Sisa "+balance.left+" hari":"Atur utang Ramadan"}<ChevronRight/></button>
  </section>
}
export function FastingDialog({d,day,today,put,mode,close,tell}:Planner&{mode:string,close:()=>void}){
  const plan=mode==="fastplan",pay=mode==="payfast";
  const bal=fastBalance(d,today),initial=day>today?today:day;
  const [s,select]=useState(initial),[kind,setKind]=useState(pay?"Qada":fastingKind(d,initial)),[total,setTotal]=useState(String(bal.total)),[start,setStart]=useState(bal.from);
  const settings={from:start,total:Number(total),included:(d["debt:5"]||[]).filter((e:any)=>e.qty>0).map((e:any)=>e.id)};
  const preview=fastBalance(plan?{...d,"fastplan:ramadan":settings}:{...d,["fasting:"+s]:kind},today);
  const old=fastingKind(d,s);
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(plan)put("fastplan:ramadan",settings);
    else{
      const note=String(new FormData(e.currentTarget).get("note")||"").trim();
      put("fasting:"+s,kind||null);put("fastnote:"+s,note||null);put("extra:"+s+":6",Core.fasts.slice(0,5).includes(kind));
    }
    close();tell(plan?"Pengaturan puasa disimpan":"Catatan puasa diperbarui");
  }
  return <Popup title={plan?"Utang puasa Ramadan":pay?"Bayar qada puasa":"Catatan puasa"} close={close}>
    <form className="stack" onSubmit={save}>
      {plan?<><label>Jumlah utang awal (hari)<input name="total" type="number" min={0} max={9999} step="1" required value={total} onChange={e=>setTotal(e.target.value)}/></label>
        <small>Masukkan total sebelum dikurangi pembayaran. Angka ini menggantikan total awal. Riwayat lama tetap ada.</small>
        <label>Hitung qada sejak (opsional)<input type="date" min="1900-01-01" max={today} value={start} onChange={e=>setStart(e.target.value)}/></label>
        <small>Kosongkan untuk menghitung semua pembayaran. Untuk Ramadan baru, pilih tanggal mulai perhitungan.</small></>:<>
        {pay?<label>Tanggal qada<input type="date" required min="1900-01-01" max={today} value={s} onChange={e=>select(e.target.value)}/></label>:<span className="count">{fmt(s)}</span>}
        {pay?<p>{old==="Qada"?"Qada sudah tercatat pada tanggal ini.":old?"Pilihan "+old+" pada tanggal ini akan diganti ke Qada.":"Satu hari qada akan dicatat untuk tanggal ini."}</p>:<label>Jenis puasa<select aria-label="Jenis puasa" value={kind} onChange={e=>setKind(e.target.value)}><option value="">Belum dicatat</option>{Core.fasts.map((x:string)=><option key={x}>{x}</option>)}</select></label>}
        <label>Catatan (opsional)<textarea key={s} rows={3} name="note" maxLength={20000} defaultValue={d["fastnote:"+s]||""} placeholder="Ceritakan pengalaman puasamu…"/></label>
      </>}
      <div className="infobox"><b>{preview.configured?"Sisa utang "+preview.left+" hari":"Belum mengatur jumlah utang"}</b><p>{preview.paid} hari qada tercatat. Satu tanggal qada harian dihitung sekali.</p>
        {!plan&&kind==="Qada"&&s<bal.from&&<p>Tanggal di luar periode perhitungan. Catatan tersimpan tanpa mengurangi saldo.</p>}
        {!plan&&bal.manualDates.has(s)&&<p>Ada pembayaran lama pada tanggal ini. Saldo tidak dipotong lagi.</p>}
      </div>
      <div className="row end"><button type="button" className="btn light" onClick={close}>Batal</button><button className="btn">Simpan</button></div>
    </form>
  </Popup>
}
const categories=["Semua","Perasaan","Momen","Tidur","Salat","Puasa"];
export function DailyLog({d,today,day,go,open}:PanelProps){
  const [search,query]=useState(""),[filter,setFilter]=useState(0),[limit,more]=useState(24);
  const rows=journalRows(d,today).filter(x=>(!filter||x.labels[filter-1])&&[x.day,fmt(x.day,{weekday:"long",day:"numeric",month:"long",year:"numeric"}),...x.labels].join(" ").toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    <div className="row findDream"><label className="priority"><Search/><input type="search" aria-label="Cari di jurnal harian" value={search} onChange={e=>query(e.target.value)} placeholder="Cari tanggal, kegiatan, atau cerita…"/></label>
      <button className="btn" onClick={()=>go(0,day>today?today:day)}><PenLine/>Tulis jurnal</button></div>
    <div className="row wrap filterRow">{categories.map((c,i)=><button key={c} aria-pressed={filter===i} onClick={()=>setFilter(i)}>{c}</button>)}</div>
    {!rows.length&&<div className="empty card"><RonaPic n={0}/>{filter||search?"Tidak ada catatan yang cocok.":"Mulai isi harimu dari beranda."}</div>}
    {rows.slice(0,limit).map(row=><section className="card dailyLog" key={row.day}>
      <div className="line"><h2>{fmt(row.day,{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</h2><button className="link" onClick={()=>go(0,row.day)}>Buka <ChevronRight/></button></div>
      {row.labels.map((v,i)=>v&&<button className="ronaRow" key={i} onClick={()=>{go([0,16,9,5,5][i],row.day);if(i===4)open("fast")}}>
        {i===0?(faces[row.mood]===-1?<Heart/>:<img alt="" className="ronaPic" src={"./public/rona/mood-"+faces[row.mood]+".webp"}/>):<RonaPic n={i-1}/>}
        <span><strong>{categories[i+1]}</strong><span className="logText">{v}</span></span><ChevronRight/>
      </button>)}
    </section>)}
    {rows.length>limit&&<button className="btn light" onClick={()=>more(limit+24)}>Tampilkan lebih banyak</button>}
  </>
}
export function Statistics({d,today,day,go}:Planner){
  const rows=journalRows(d,today).filter(r=>r.day.slice(0,7)===day.slice(0,7));
  const count=(f:(x:typeof rows[number])=>boolean)=>rows.filter(f).length;
  const active=cycleState(d);
  const periodDays=Core.calendar(day).filter((s:string)=>s.startsWith(day.slice(0,7))&&Core.current(active,s,today)).length;
  const fasting=Core.fasts.slice(0,5),dreams=dreamList(d).filter(r=>r.day.startsWith(day.slice(0,7))).length;
  const moments=rows.reduce((sum,r)=>sum+r.moments,0);
  const balance=fastBalance(d,today);
  const totals=[[rows.length,"Hari terisi"],[periodDays,"Hari haid"],[moments,"Momen"],[count(r=>fasting.includes(r.kind)),"Hari puasa"]];
  const bars=(title:string,labels:string[],values:number[],unit:string,footer?:ReactNode)=><section className="card chartCard"><h2>{title}</h2>
    {labels.map((s,i)=><div className="barRow" key={s}><span>{s}</span><div className="meter"><div style={{width:(100*values[i]/Math.max(1,...values))+"%"}}/></div><b>{values[i]} {unit}</b></div>)}{footer}</section>;
  return <>
    <MonthNav s={day} jump={s=>go(17,s)}/>
    <div className="ronaTotals">{totals.map(([n,t])=><div className="card" key={t}><b>{n}</b><span>{t}</span></div>)}</div>
    <div className="grid">
      {bars("Suasana hati",feelings,feelings.map((_,i)=>count(r=>r.mood===i)),"hari")}
      {bars("Salat",prayers,prayers.map(pr=>count(r=>r.prayers.includes(pr))),"kali",<p className="hint">Jeda salat pada {count(r=>!!d["rest:"+r.day])} hari.</p>)}
      {bars("Puasa",fasting,fasting.map(k=>count(r=>r.kind===k)),"hari",<button className="link" onClick={()=>go(6)}>{balance.configured?"Sisa utang puasa · "+balance.left+" hari":"Atur utang Ramadan"}<ChevronRight/></button>)}
      {bars("Jurnal",["Aktivitas","Tidur","Perasaan"],[count(r=>!!r.labels[1]),count(r=>!!r.labels[2]),count(r=>r.mood!=null)],"hari",<p className="hint">{moments} momen tercatat. Hari kosong tidak masuk hitungan.</p>)}
    </div>
  </>
}
export function ImportRona({d,today,apply,close}:{d:Data,today:string,apply:(x:Data)=>void,close:()=>void}){
  const [input,setInput]=useState<any>(null),[err,fail]=useState("");
  const plan=input?ronaImport(input,d,today):null;
  async function read(f?:File){
    setInput(null);fail("");if(!f)return;
    try{
      if(f.size>20*1024*1024)throw Error("File melebihi 20 MB.");
      const raw=JSON.parse(await f.text());ronaImport(raw,d,today);setInput(raw);
    }catch{fail("Pilih cadangan JSON Rona yang valid dan berukuran maksimal 20 MB.")}
  }
  return <Popup close={close} title="Impor Rona">
    <div className="stack"><p>Di aplikasi Rona lama, buka Pengaturan → Cadangkan dan pulihkan → Unduh cadangan. Pilih file JSON itu di sini.</p>
      <label>Cadangan Rona<input type="file" accept=".json,application/json" onChange={e=>read(e.target.files?.[0])}/></label>
      {err&&<p role="alert">{err}</p>}
      {plan&&<div className="infobox"><strong>{plan.days} tanggal jurnal · {plan.periods} periode haid baru</strong>
        <p>{Object.keys(plan.add).length} isian akan ditambahkan. {plan.skipped} isian yang sudah ada, bertumpuk, atau bertanggal mendatang dilewati.</p></div>}
      <small>Bloom mempertahankan isian yang sudah ada. Setelah kamu setujui, catatan baru termasuk data haid ikut tersimpan di akun privat dan browser ini.</small>
      <div className="row end"><button className="btn light" onClick={close}>Batal</button><button className="btn" disabled={!plan||!Object.keys(plan.add).length} onClick={()=>{if(plan)apply(plan.add)}}><Upload/>Impor ke Bloom</button></div>
    </div>
  </Popup>
}
