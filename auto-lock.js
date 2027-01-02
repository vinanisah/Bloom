// Perangkat lokal: preferensi kunci otomatis saja, tidak menyimpan sandi atau token.
const KEY="bloom:autolock:v1";
const EVENT="bloom-autolock-change";
let fallback=true;
export function autoLockEnabled(){
 try{const value=localStorage.getItem(KEY);return value===null?fallback:value!=="off"}catch{return fallback}
}
export function setAutoLock(enabled){
 fallback=!!enabled;
 try{localStorage.setItem(KEY,enabled?"on":"off")}catch{}
 window.dispatchEvent(new Event(EVENT));
}
export function bindAutoLock(session){
 let last=Date.now();
 const check=()=>{if(autoLockEnabled()&&Date.now()-last>=300000)session.exit()};
 const touch=()=>{if(autoLockEnabled()&&Date.now()-last>=300000)session.exit();else last=Date.now()};
 const reset=()=>{last=Date.now()};
 const storage=e=>{if(e.key===KEY||e.key===null)reset()};
 const events=["keydown","pointerdown","scroll","input","touchstart"];
 const timer=setInterval(check,2000);
 events.forEach(k=>window.addEventListener(k,touch,true));
 window.addEventListener("pagehide",session.exit);
 document.addEventListener("visibilitychange",check);
 window.addEventListener(EVENT,reset);
 window.addEventListener("storage",storage);
 const bus=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("bloom-lock"):null;
 if(bus)bus.onmessage=()=>session.exit();
 return ()=>{bus?.close();clearInterval(timer);events.forEach(k=>window.removeEventListener(k,touch,true));document.removeEventListener("visibilitychange",check);window.removeEventListener("pagehide",session.exit);window.removeEventListener(EVENT,reset);window.removeEventListener("storage",storage)};
}
export function AutoLockOption({ui,useState,useEffect}){
 const [enabled,set]=useState(autoLockEnabled);
 useEffect(()=>{const sync=()=>set(autoLockEnabled());window.addEventListener(EVENT,sync);window.addEventListener("storage",sync);return ()=>{window.removeEventListener(EVENT,sync);window.removeEventListener("storage",sync)}},[]);
 return ui.jsxs("div",{className:"stack",children:[
 ui.jsxs("label",{className:"toggleCheck",children:[ui.jsx("input",{type:"checkbox",checked:enabled,onChange:e=>{const next=e.target.checked;if(!next&&!confirm("Nonaktifkan kunci otomatis di browser ini? Bloom akan tetap terbuka saat ditinggal. Gunakan hanya pada perangkat pribadi."))return;setAutoLock(next);set(next)}}),"Kunci otomatis setelah 5 menit"]}),
 ui.jsx("small",{children:enabled?"Aktif · Bloom akan mengunci saat tidak digunakan.":"Nonaktif · Bloom tetap terbuka selama sesi berjalan. Kunci manual jika perangkat ditinggal."}),
 ui.jsx("small",{children:"Pilihan ini khusus browser ini. Masuk dengan akun dan sandi Bloom tetap diperlukan saat membuka sesi baru; jurnal mimpi tetap terkunci terpisah."})
 ]});
}
