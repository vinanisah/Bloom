"use client";
import {useEffect,useState} from "react";
import {call,seal,unseal,Session} from "./session";
type Row={field:string,val:string,rev:number};
type Pending={val:string,base:number};
export type Data=Record<string,any>;
type View={data:Data,ready:boolean,status:string,conflict:string,local:boolean};
export const pendingHeaders={"X-Bloom":"1","Content-Type":"application/json"};
export function createStore(session:Session){
  let account="", cursor=0, data:Data={}, rev:Record<string,number>={}, queue:Record<string,Pending>={}, conflicts:Record<string,Row>={};
  let running=false, local=true, ready=false, status="Memuat…", timer:any;
  const saved:Record<string,string>={};
  let listener=(v:View)=>{};
  function emit(){
    listener({data:{...data},ready,status,conflict:Object.keys(conflicts)[0]||"",local});
  }
  const cacheWork=new Map<string,Pending>();
  function cache(){
    if(!account||!ready)return;
    const prefix="bloom-v1:"+account+":pending:";
    try{
      for(const field of Object.keys(saved)){
        if(queue[field])continue;
        if(localStorage.getItem(prefix+field)===saved[field])localStorage.removeItem(prefix+field);
        delete saved[field];cacheWork.delete(field);
      }
      for(const [field,pending] of Object.entries(queue)){
        if(cacheWork.get(field)===pending)continue;
        cacheWork.set(field,pending);
        seal(session,field,JSON.stringify(pending)).then(raw=>{
          if(queue[field]!==pending)return;
          localStorage.setItem(prefix+field,raw);saved[field]=raw;
        }).catch(()=>{local=false;emit()});
      }
    }catch{local=false}
  }
  function absorb(row:Row){
    const {field:f,val,rev:version}=row;
    if(version<(rev[f]||0))return;
    rev[f]=version;
    if(queue[f] && queue[f].val!==val){
      if(version>queue[f].base)conflicts[f]=row;
      return;
    }
    data[f]=JSON.parse(val);
    delete queue[f];delete conflicts[f];
  }
  function plan(delay=240){
    clearTimeout(timer);timer=setTimeout(()=>sync(false),delay);
  }
  function modify(field:string,value:any){
    if(!ready||field.startsWith("dream")!==session.dream)return;
    data[field]=value;
    queue[field]={val:JSON.stringify(value),base:queue[field]?.base??rev[field]??0};
    status="Menyimpan…";cache();emit();plan();
  }
  function modifyMany(patch:Data){
    if(!ready)return;
    for(const [field,value] of Object.entries(patch)){
      if(field.startsWith("dream")!==session.dream)continue;
      data[field]=value;queue[field]={val:JSON.stringify(value),base:queue[field]?.base??rev[field]??0};
    }
    status="Menyimpan…";cache();emit();plan();
  }
  function resolve(keep:boolean){
    const f=Object.keys(conflicts)[0],r=conflicts[f];
    if(!r)return;
    if(keep)queue[f]={...queue[f],base:r.rev};
    else{delete queue[f];absorb(r)}
    delete conflicts[f];cache();emit();plan(1);
  }
  async function sync(check=true){
    if(running)return;
    running=true;
    try{
      if(check||!ready){
        let more=true, changed=false;
        while(more){
          const res=await call(session,"/api/plan?after="+cursor+(session.dream?"&dream=1":""),{cache:"no-store",signal:AbortSignal.timeout(15000)});
          if(!res.ok)throw Error("load");
          const out=await res.json() as {owner:string,rows:Row[]};
          if(account && account!==out.owner){location.reload();return}
          if(!account){
            account=out.owner;
            try{
              localStorage.removeItem("bloom-v1:"+account);
              const prefix="bloom-v1:"+account+":pending:";
              for(let i=0;i<localStorage.length;i++){
                const key=localStorage.key(i);
                if(!key?.startsWith(prefix))continue;
                const field=key.slice(prefix.length),raw=localStorage.getItem(key);
                if(!raw||field.startsWith("dream")!==session.dream)continue;
                const pending=JSON.parse(await unseal(session,field,raw));
                data[field]=JSON.parse(pending.val);
                queue[field]=pending;saved[field]=raw;
              }
            }catch{local=false}
          }
          for(const r of out.rows){absorb(r);cursor=Math.max(cursor,r.rev);changed=true}
          more=out.rows.length===500;
        }
        if(!ready||changed){ready=true;cache();emit()}
      }
      while(ready){
        const f=Object.keys(queue).find(k=>!conflicts[k]);if(!f)break;
        const sent=queue[f];
        const res=await call(session,"/api/plan",{method:"POST",headers:pendingHeaders,body:JSON.stringify({account,field:f,...sent}),keepalive:sent.val.length<15000,signal:AbortSignal.timeout(15000)});
        if(!res.ok && res.status!==409)throw Error("save");
        const row:Row=await res.json();
        if(row.val===sent.val && queue[f]!==sent){
          rev[f]=row.rev;queue[f]={...queue[f],base:row.rev};
        }else absorb(row);
        cache();
      }
      status=Object.keys(conflicts).length?"Perlu ditinjau":"Tersinkron";
    }catch{
      status=ready?(Object.keys(queue).length?(local?"Tersimpan di browser":"Belum tersimpan"):"Koneksi terputus"):"Gagal terhubung";
    }finally{running=false;emit()}
  }
  return {modify,modifyMany,resolve,sync,getRemote:(field:string)=>conflicts[field]?.val,
    start(cb:(v:View)=>void){
      listener=cb;sync();
      const refresh=()=>{if(document.visibilityState==="visible")sync();else if(Object.keys(queue).length)sync(false)};
      const interval=setInterval(refresh,12000);
      window.addEventListener("online",refresh);window.addEventListener("focus",refresh);document.addEventListener("visibilitychange",refresh);
      return ()=>{listener=()=>{};clearInterval(interval);window.removeEventListener("online",refresh);window.removeEventListener("focus",refresh);document.removeEventListener("visibilitychange",refresh)};
    }
  };
}
const empty:View={ready:false,data:{},status:"Memuat…",conflict:"",local:true};
export function usePlan(session:Session|null){
  const [{store,access},setStore]=useState(()=>({store:createStore(session!),access:session}));
  const [state,update]=useState<View>(empty);
  if(session!==access){setStore({store:createStore(session!),access:session});update(empty)}
  useEffect(()=>{if(access)return store.start(update)},[store,access]);
  return {...(session&&session===access?state:empty),...store};
}
