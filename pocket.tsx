"use client";
import {useState} from "react";
import {Wallet,Check,ShoppingBasket,PiggyBank} from "lucide-react";
import {Editor,Segments,Panel,meter,rows,fieldTitle,noteField,picture,urlField} from "./collection";
import {fmt,rupiah,move,uid,matching} from "./model";
import {left,distance} from "./rhythm";
export const expenses=["Makanan","Rumah","Pendidikan","Transportasi","Kesehatan","Hobi","Hadiah","Belanja","Lainnya"];
const price=['price','Harga perkiraan per barang (Rp)','number',true,1];
const sum=(list:any[],key:string)=>list.reduce((s,x)=>s+(+x[key]||0),0);
export function Expenses({d,put,day,go}:any){
 const month=day.slice(0,7),list=rows(d,'cash').filter(x=>x.sign===-1&&x.date.startsWith(month)),total=sum(list,'amount'),budget=d["budget:"+month]||0;
 const cats=[...new Set(list.map(x=>x.category||'Lainnya'))];
 return <section className="card stack"><div className="line wrap"><h2>Anggaran {month}</h2><button className="link" onClick={()=>go(26)}>Celengan & belanja</button></div>
 <label>Batas pengeluaran (Rp)<input type="number" min={0} value={budget||''} onChange={e=>put("budget:"+month,Math.max(0,+e.target.value))}/></label>
 {budget>0&&<>{meter(total,budget)}<b>{budget<total?'Melebihi batas ':'Tersisa '}{rupiah(Math.abs(budget-total))}</b></>}
 {cats.map(c=>{const n=sum(list.filter(x=>(x.category||'Lainnya')===c),'amount');return <div key={c}><div className="line"><span>{c}</span><b>{rupiah(n)}</b></div>{meter(n,total)}</div>})}
 </section>
}
const cashKey=(key:string)=>'cash:shop-'+key.replace(':','-');
export function Shopping(p:any){
 const {d,put,apply,today,go,short,tell}=p;
 const [tab,set]=useState(0),[order,buy]=useState<any>(null),[jar,pick]=useState<any>(null),[finished,show]=useState(false);
 const wishes=rows(d,'wish'),shop=rows(d,'shop'),jars=rows(d,'jar'),deposits=rows(d,'deposit');
 const saved=(key:string)=>sum(deposits.filter(x=>x.jar===key),'amount');
 const open=shop.filter(x=>!x.done),total=open.reduce((s,x)=>s+x.price*x.qty,0);
 const cash=(x:any)=>d[cashKey(x.key)],spent=(x:any)=>cash(x)?.amount??x.actual??0;
 const key='shopping:'+today.slice(0,7),budget=d[key]||0,paid=shop.filter(x=>x.done&&(cash(x)?.date||x.paid||"").startsWith(today.slice(0,7))).reduce((s,x)=>s+spent(x),0);
 const act=(x:any,update:any)=><>{!x.done?<button className="link" onClick={()=>buy(x)}><Check/>Sudah dibeli</button>:<><b>{rupiah(spent(x))}</b>{cash(x)&&<button className="link" onClick={()=>go(8,cash(x).date)}>Lihat transaksi</button>}
 <button className="link" onClick={()=>{if(confirm("Batalkan pembelian beserta transaksi yang terhubung?"))apply({[x.key]:{...x,done:false,paid:null,actual:null},[cashKey(x.key)]:null})}}>Batalkan beli</button></>}
 {x.key.startsWith("wish:")&&!x.done&&!jars.some(j=>j.wish===x.key)&&<button className="link" onClick={()=>{put("jar:"+uid(),{title:x.title,goal:x.price,wish:x.key,date:x.date,added:Date.now()});set(2)}}>Buat celengan</button>}</>;
 if(short)return <section className="card stack"><h2><ShoppingBasket/> Daftar belanja</h2><b>{open.length} barang · {rupiah(total)}</b><button className="link" onClick={()=>go(26)}>Buka belanja & wishlist</button></section>;
 return <><Segments options={['Wishlist','Belanja','Celengan']} selected={tab} set={set}/>
 {tab<2&&<label className="toggleCheck"><input type="checkbox" checked={finished} onChange={()=>show(!finished)}/>Tampilkan juga yang sudah dibeli</label>}
 {!tab&&<Editor {...p} group="wish" title="Wishlist" gallery search fields={[['title','Nama barang','text',true],price,['need','Prioritas',['Ingin','Perlu','Mendesak']],['date','Target beli','date'],urlField,picture,noteField]} action={act} filter={(x:any)=>finished||!x.done} custom={(x:any)=>{const j=jars.find(t=>t.wish===x.key);return <><small>{x.need} · {rupiah(x.price)} {x.date&&' · '+fmt(x.date)}</small>{j&&<><small>Ditabung {rupiah(saved(j.key))}</small>{meter(saved(j.key),x.price)}</>}</>}}/>}
 {tab===1&&<Editor {...p} group="shop" title="Daftar belanja" search init={{qty:1}} fields={[['title','Barang','text',true],['qty','Jumlah','number',true,1,9999],price,['category','Kategori',expenses],noteField]} action={act} filter={(x:any)=>finished||!x.done} custom={(x:any)=><small>{x.qty} × {rupiah(x.price)} · {x.category} · {rupiah(x.qty*x.price)}</small>}>
 <label>Anggaran belanja {today.slice(0,7)} (Rp)<input min="0" type="number" value={budget||''} onChange={e=>put(key,Math.max(0,+e.target.value))}/></label>
 <p>Perkiraan daftar aktif {rupiah(total)} · Sudah dibeli bulan ini {rupiah(paid)}</p>
 {budget>0&&<><b>Sisa setelah daftar aktif {rupiah(budget-paid-total)}</b>{meter(paid+total,budget)}</>}
 <small>Hapus barang untuk mengeluarkannya dari rekap daftar ini. Riwayat transaksi di Keuangan tetap ada.</small></Editor>}
 {tab===2&&<Editor {...p} group="jar" title="Celengan" gallery fields={[fieldTitle,['goal','Target tabungan (Rp)','number',true,1],['date','Target tanggal','date'],noteField]}
 clean={(x:any)=>apply(Object.fromEntries(deposits.filter(a=>a.jar===x.key).map(a=>[a.key,null])))}
 custom={(x:any)=>{const amount=saved(x.key),pct=Math.min(100,Math.round(100*amount/x.goal));return <div className="jarRow"><div className="bJar"><i style={{height:pct+'%'}}/><b>{pct}%</b></div><div><b>{rupiah(amount)}</b><p>dari {rupiah(x.goal)}</p><small>{x.date&&fmt(x.date)} {amount>=x.goal?'· Tercapai!':''}</small></div></div>}}
 action={(x:any)=><button className="link" onClick={()=>pick(x)}>Setor, tarik & riwayat</button>}>
 <small>Saldo celengan dicatat terpisah dari pengeluaran. Menghapus celengan juga menghapus riwayat setorannya.</small></Editor>}
 {order&&<Panel title={'Beli '+order.title} close={()=>buy(null)}><form className="stack" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),amount=Number(f.get('amount')),date=String(f.get('date')),linked=f.has('cash');
 const v={...order,done:true,actual:amount,paid:date};apply({[order.key]:v,...linked?{[cashKey(order.key)]:{title:order.title,date,amount,category:order.category||'Belanja',added:Date.now(),sign:-1}}:{}});buy(null);tell(linked?'Pengeluaran tercatat':'Pembelian disimpan')}}>
 <label>Total yang dibayar (Rp)<input required type="number" min="0" name="amount" defaultValue={order.price*(order.qty||1)}/></label>
 <label>Tanggal beli<input required type="date" name="date" max={today} defaultValue={today}/></label>
 <label className="toggleCheck"><input type="checkbox" name="cash" defaultChecked/>Catat sekali di Keuangan</label><button className="btn">Konfirmasi pembelian</button></form></Panel>}
 {jar&&<Panel title={jar.title} close={()=>pick(null)}><form className="stack" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget),amount=Number(f.get("amount"))*Number(f.get("mode"));
 if(amount+saved(jar.key)<0)return alert("Saldo tidak cukup.");
 put("deposit:"+uid(),{jar:jar.key,amount,date:f.get("date"),added:Date.now()});e.currentTarget.reset()}}>
 <b>Saldo {rupiah(saved(jar.key))}</b><div className="fields"><label>Jenis<select name="mode"><option value="1">Setor</option><option value="-1">Tarik</option></select></label><label>Tanggal<input type="date" required name="date" defaultValue={today} max={today}/></label></div>
 <label>Jumlah (Rp)<input required type="number" min="1" name="amount"/></label><button className="btn">Simpan</button></form>
 {deposits.filter(x=>x.jar===jar.key).map(x=><div className="line item" key={x.key}>{fmt(x.date)} · {rupiah(x.amount)}<button disabled={saved(jar.key)<x.amount} className="link" onClick={()=>{if(confirm("Hapus catatan ini?"))put(x.key,null)}}>Hapus</button></div>)}</Panel>}
 </>
}

