// Built by pack.mjs. Static fallback contains no application or credentials.
const site='https://dev.thetibu.in';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow, noarchive, nosnippet','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Permissions-Policy':'camera=(),microphone=(),geolocation=(self)'};
const reply=(body,status=403,extra={})=>new Response(body,{status,headers:{...headers,...extra}});
const decode=s=>Uint8Array.fromBase64 ? Uint8Array.fromBase64(s) : Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const bytes=s=>new TextEncoder().encode(s);
const decrypt=async(key,blob,aad)=>{
 const a=decode(blob);
 const k=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']);
 return crypto.subtle.decrypt({name:'AES-GCM',iv:a.slice(0,12),additionalData:bytes(aad)},k,a.slice(12));
};
const login=`<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TIBU private QA</title>
<style>body{font:18px system-ui;color:#5a2348;background:#fffaf4;margin:10vh auto;max-width:25rem;padding:1rem}label,input,button{display:block;box-sizing:border-box;width:100%;font:inherit}input,button{padding:.8rem;margin:.4rem 0 1rem;border:1px solid #865974;border-radius:12px}button{background:#5a2348;color:white}</style>
<h1>TIBU private QA</h1><p>Use your tester pass for this device. Sign in to a test account separately after entry.</p>
<form method="post" action="/__qa"><label>Tester email<input name="email" type="email" autocomplete="username" required></label><label>Tester pass<input name="pass" type="password" autocomplete="current-password" required></label><button>Continue</button></form><p role="status"></p>
<script>document.forms[0].onsubmit=async e=>{e.preventDefault();const b=document.querySelector('button');b.disabled=true;try{const r=await fetch('/__qa',{method:'POST',body:new URLSearchParams(new FormData(e.target))});if(r.ok){location.reload();return}}catch{}document.querySelector('[role=status]').textContent='Access unavailable. Check your tester pass and try again.';b.disabled=false}</script></html>`;
async function unlock(token) {
 if(!/^[01]\.[A-Za-z0-9_-]{43}$/.test(token))return null;
 const [id,pass]=token.split('.');
 try{return await decrypt(decode(pass.replaceAll('-','+').replaceAll('_','/')+'='),config.wrap[id],config.emails[id])}catch{return null}
}
export default {async fetch(req){
 const u=new URL(req.url);
 if(u.origin!==site||Date.now()>config.expires)return reply('Private QA - access denied');
 if(u.pathname==='/robots.txt')return reply('User-agent: *\nDisallow: /',200);
 const cookie='__Host-tibuQA';
 if(req.method==='POST'&&u.pathname==='/__qa'){
 if(req.headers.get('Origin')!==site||!req.headers.get('content-type')?.startsWith('application/x-www-form-urlencoded')||Number(req.headers.get('content-length')||9999)>512)return reply('Denied');
 const form=new URLSearchParams(await req.text());
 const token=config.emails.indexOf(form.get('email')?.trim().toLowerCase())+'.'+form.get('pass');
 if(!await unlock(token))return reply('Denied');
 return reply(null,204,{'Set-Cookie':cookie+'='+token+'; Path=/; Max-Age=28800; HttpOnly; Secure; SameSite=Lax'});
 }
 if(!['GET','HEAD'].includes(req.method))return reply('Denied');
 if(u.pathname==='/__qa/exit')return reply('Device signed out',200,{'Set-Cookie':cookie+'=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax'});
 const key=await unlock((req.headers.get('Cookie')||'').split(/; */).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)||'');
 if(!key)return req.headers.get('accept')?.includes('text/html')?reply(login,401,{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"}):reply('Denied');
 const path=Object.hasOwn(config.files,u.pathname)?u.pathname:!u.pathname.startsWith('/assets/')&&req.headers.get('accept')?.includes('text/html')?'/index.html':'';
 if(!path)return reply('Missing',404);
 const [mime,body]=config.files[path];
 return reply(req.method==='HEAD'?null:await decrypt(key,body,path),200,{'Content-Type':mime,'X-Tibu-Build':config.build});
}};
