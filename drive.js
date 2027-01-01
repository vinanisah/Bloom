"use strict";
// Halaman terpisah. Hanya file cadangan yang dipilih yang dikirim setelah izin Google.
const gId=String(window.BLOOM_CONFIG?.googleClientId||"").trim();
const el=id=>document.getElementById(id);
const say=text=>el("status").textContent=text;
const file=el("file"),send=el("send");
if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(gId)){
 el("picker").style.display="none";say("Drive belum dihubungkan. Kamu bisa mengunggah file .bloom secara manual.");
}else{
 el("picker").hidden=false;
 const script=document.createElement("script");script.src="https://accounts.google.com/gsi/client";script.async=true;
 let selected=null;
 function unlock(){file.disabled=false;send.disabled=!selected}
 function fail(){say("File belum tersimpan. Periksa izin Google dan koneksi atau unggah manual.");unlock()}
 script.onerror=fail;
 script.onload=()=>{
   say("Setiap unggahan membuat salinan baru.");
   const oauth=google.accounts.oauth2.initTokenClient({
     client_id:gId,scope:"https://www.googleapis.com/auth/drive.file",include_granted_scopes:false,
     error_callback:fail,
     callback:async result=>{
       if(result.error||!result.access_token||!selected)return fail();
       try{
         say("Mengunggah salinan terenkripsi…");
         const auth="Bearer "+result.access_token;
         const r=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name",{
           method:"POST",headers:{Authorization:auth,"Content-Type":"application/json; charset=UTF-8",
              "X-Upload-Content-Type":"application/octet-stream","X-Upload-Content-Length":String(selected.size)},
           body:JSON.stringify({name:selected.name,mimeType:"application/octet-stream"})
         });
         const location=r.headers.get("location");
         if(!r.ok||!location||new URL(location).origin!=="https://www.googleapis.com")throw Error();
         const out=await fetch(location,{method:"PUT",headers:{Authorization:auth,"Content-Type":"application/octet-stream"},body:selected});
         if(!out.ok||!(await out.json()).id)throw Error();
         say("Berhasil disimpan di Drive Saya. "+selected.name);
         selected=null;file.value="";unlock();
       }catch{fail()}
     }
   });
   file.disabled=false;
   file.onchange=async()=>{
     const f=file.files?.[0];selected=null;send.disabled=true;
     if(!f)return;file.disabled=true;
     try{
       if(f.size>100000000||!f.name.toLowerCase().endsWith(".bloom"))throw Error();
       const doc=JSON.parse(await f.text());
       if(doc.type!=="bloom-backup-v1"||!/^[\da-f-]{36}$/.test(doc.salt)||typeof doc.payload!=="string"||!doc.payload.startsWith("b4.")||Object.keys(doc).length!==3)throw Error();
       selected=f;say("Siap disimpan. Pilih akun Google pribadimu.");
     }catch{say("Pilih file .bloom terenkripsi yang valid.")}
     unlock();
   };
   send.onclick=()=>{if(!selected)return;send.disabled=file.disabled=true;say("Menunggu izin dari Google…");try{oauth.requestAccessToken({prompt:"select_account"})}catch{fail()}};
 };
 file.disabled=true;document.head.append(script)
}
