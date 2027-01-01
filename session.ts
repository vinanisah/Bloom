import {remote} from "./bridge";
export type Session={owner:string,token:string,dream:boolean,key:CryptoKey,exit:()=>void};
const utf=new TextEncoder();
export const headers=(s:Session)=>({"X-Bloom-Session":s.token,"X-Bloom":"1"});
export async function call(s:Session,url:string,options:RequestInit={}){
 const res=await remote(url,{...options,cache:"no-store",headers:{...options.headers,...headers(s)}},s);
 if(res.status===401)s.exit();return res;
}
export async function access(owner:string,body:any,s?:Session){
 const r=await remote("/api/access",{method:"POST",headers:{"X-Bloom":"1","Content-Type":"application/json",...s?headers(s):{}},body:JSON.stringify({owner,...body}),cache:"no-store",keepalive:body.mode==="lock"});
 if(!r.ok){
   if(r.status===401)s?.exit();
   throw Error(r.status===429?"Tunggu satu menit sebelum mencoba lagi.":r.status===409?"Status sandi berubah. Muat ulang halaman.":r.status===403?"Sandi atau kode pemulihan tidak cocok.":"Periksa koneksi.");
 }
 return await r.json() as any;
}
export async function makeKey(secret:string){
 const hash=await crypto.subtle.digest("SHA-256",utf.encode(secret));
 return crypto.subtle.importKey("raw",hash,"AES-GCM",false,["encrypt","decrypt"]);
}
export async function proof(pass:string,salt:string){
 const key=await crypto.subtle.importKey("raw",utf.encode(pass),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:utf.encode("bloom/"+salt),iterations:600000},key,256);
 return Array.from(new Uint8Array(bits),n=>n.toString(16).padStart(2,"0")).join("");
}
export async function seal(s:Session,field:string,value:string){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const result=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:utf.encode(field)},s.key,utf.encode(value));
 const joined=new Uint8Array(12+result.byteLength);joined.set(iv);joined.set(new Uint8Array(result),12);
 let binary="";for(let i=0;i<joined.length;i+=16384)binary+=String.fromCharCode(...joined.subarray(i,i+16384));
 return "b4."+btoa(binary);
}
export async function unseal(s:Session,field:string,text:string){
 if(!text.startsWith("b4."))return text;
 const bytes=Uint8Array.from(atob(text.slice(3)),x=>x.charCodeAt(0));
 return new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:utf.encode(field)},s.key,bytes.slice(12)));
}
