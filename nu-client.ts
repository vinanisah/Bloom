import type {Session} from './session';
import {client} from './bridge';
import {readNu} from './nu-data';
export const mapURL='./public/batas-nu.json';
export const creditURL='./public/Sumber-wilayah.txt';
export async function fetchNu(session:Session,id:string,ym:string,signal:AbortSignal){
 if(!client)throw Error('setup');
 const {data,error}=await client.rpc('bloom_jadwal',{ticket:session.token,area:id,ym}).abortSignal(signal);
 if(error)throw Error(error.code==='PGRST202'||error.code==='42883'?'setup':'network');
 if(data?.status!==200)throw Error(data?.status===404?'absent':data?.status===501?'setup':'network');
 return readNu(data.page,id,ym)
}
