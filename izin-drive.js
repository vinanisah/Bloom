"use strict";
(()=>{
 const origin=location.origin, id=String(window.BLOOM_CONFIG?.googleClientId||"").trim(),opener=window.opener;
 const btn=document.getElementById("accept"),msg=document.getElementById("notice");
 document.getElementById("close").onclick=()=>window.close();
 if(!opener||location.protocol!=="https:"&&location.hostname!=="localhost"||!/^[\w-]+\.apps\.googleusercontent\.com$/.test(id)){msg.textContent="Buka dari Pengaturan Bloom di alamat HTTPS yang terdaftar.";return}
 function accept(e){
   if(e.origin!==origin||e.source!==opener||e.data!=="bloom-drive-port"||!e.ports[0])return;
   window.removeEventListener("message",accept);
   const pipe=e.ports[0];
   window.opener=null;
   const fail=()=>{msg.textContent="Belum terhubung. Tutup jendela dan coba lagi dari Bloom.";btn.disabled=true;pipe.postMessage({error:true})};
   const lib=document.createElement('script');lib.src="https://accounts.google.com/gsi/client";lib.onerror=fail;
   lib.onload=()=>{
    try{
     const scope="https://www.googleapis.com/auth/drive.file";
     const client=google.accounts.oauth2.initTokenClient({client_id:id,scope,include_granted_scopes:false,error_callback:fail,callback:r=>{
       if(!r.access_token||r.error||!google.accounts.oauth2.hasGrantedAllScopes(r,scope))return fail();
       pipe.postMessage({token:r.access_token,ttl:Number(r.expires_in)});
       msg.textContent="Kembali ke Bloom untuk melihat status.";window.close()
     }});
     msg.textContent="Pilih akun pribadimu untuk menyimpan salinan.";btn.disabled=false;
     btn.onclick=()=>{btn.disabled=true;try{client.requestAccessToken({prompt:"select_account"})}catch{fail()}}
    }catch{fail()}
   };
   document.head.appendChild(lib)
 }
 window.addEventListener("message",accept);opener.postMessage("bloom-drive-ready",origin);
})();
