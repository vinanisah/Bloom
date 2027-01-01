import {createClient} from "@supabase/supabase-js";
import {seal,unseal,type Session} from "./session";

const cfg=(globalThis as any).BLOOM_CONFIG||{};
const url=String(cfg.supabaseUrl||"").trim().replace(/\/+$/,"");
const pk=String(cfg.publishableKey||"").trim();
export const driveId=String(cfg.googleClientId||"").trim();
function publicKey(){
 if(/^sb_publishable_[\w-]+$/.test(pk))return true;
 try{return pk.startsWith("eyJ")&&JSON.parse(atob(pk.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"))).role==="anon"}catch{return false}
}
export const client=/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url)&&publicKey()
 ?createClient(url,pk,{auth:{persistSession:false,detectSessionInUrl:false,autoRefreshToken:true}}):null;

const answer=(body:any,status=200)=>Response.json(body??null,{status});
async function photo(id:string,method:string,body:any,s:Session){
 if(!client||!s||s.dream||!/^[-a-f0-9]{36}$/.test(id))return answer(null,400);
 const bucket=client.storage.from("bloom-photos"),path=s.owner+"/"+id;
 const additionalData=new TextEncoder().encode(path);
 if(method==="DELETE"){
   const {error}=await bucket.remove([path]);return answer(!error,error?500:200)
 }
 if(method==="POST"){
   if(!(body instanceof Blob)||body.size>6000000)return answer(null,400);
   const iv=crypto.getRandomValues(new Uint8Array(12));
   const packed=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData},s.key,await body.arrayBuffer());
   const {error}=await bucket.upload(path,new Blob([iv,packed],{type:"application/octet-stream"}),{contentType:"application/octet-stream",upsert:false});
   return answer(!error,error?500:200)
 }
 const {data,error}=await bucket.download(path);if(error||!data)return answer(null,404);
 const buf=await data.arrayBuffer();
 const img=await crypto.subtle.decrypt({name:"AES-GCM",iv:buf.slice(0,12),additionalData},s.key,buf.slice(12));
 return new Response(img,{headers:{"Content-Type":"image/jpeg"}})
}
export async function remote(path:string,options:RequestInit={},s?:Session){
 if(!client)return answer(null,503);
 const u=new URL(path,"https://bloom.invalid"),method=options.method||"GET";
 const route=u.pathname.split("/").pop();
 if(route==="photo")return photo(u.searchParams.get("id")||"",method,options.body,s!);
 const action=route+(method==="POST"?"_put":"_get");
 const token=new Headers(options.headers).get("X-Bloom-Session")||"";
 const payload=typeof options.body==="string"?JSON.parse(options.body):{};
 if(action==="plan_get"){payload.after=Number(u.searchParams.get("after"));payload.dream=u.searchParams.has("dream")}
 if(action==="plan_put")payload.val=await seal(s!,payload.field,payload.val);
 if(action==="letters_put"&&!payload.remove){
   payload.title=await seal(s!,"title:"+payload.id,payload.title);
   payload.body=await seal(s!,"body:"+payload.id,payload.body);
 }
 let req=client.rpc("bloom_api",{action,token,payload});
 if(options.signal)req=req.abortSignal(options.signal);
 const {data,error}=await req;
 if(error||!data)return answer(null,503);
 const {body,status}=data;
 if(status===200||status===409){
   if(route==="plan"){
     const rows=body?.rows||[body];
     await Promise.all(rows.map(async(row:any)=>{if(row?.val)row.val=await unseal(s!,row.field,row.val)}))
   }
   if(action==="letters_get")await Promise.all(body.letters.map(async(l:any)=>{
     l.title=await unseal(s!,"title:"+l.id,l.title);
     if(l.body)l.body=await unseal(s!,"body:"+l.id,l.body);
   }));
 }
 return answer(body,status)
}
