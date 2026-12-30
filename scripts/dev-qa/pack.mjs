import fs from 'node:fs';
import {randomBytes,createCipheriv,createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const input=process.argv[2],out=process.argv[3];
const passes=process.env.TIBU_PASSES.split(',');
delete process.env.TIBU_PASSES;
assert.equal(new Set(passes).size,2);
const key=randomBytes(32);
function seal(k,b,aad){
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',k,iv);
 c.setAAD(Buffer.from(aad));
 return Buffer.concat([iv,c.update(b),c.final(),c.getAuthTag()]).toString('base64');
}
const emails=process.env.TIBU_TESTERS.split(',');
assert.equal(new Set(emails).size,2);
const wrap=passes.map((p,i)=>seal(Buffer.from(p,'base64url'),key,emails[i]));
const types={js:'text/javascript',css:'text/css',webp:'image/webp',woff:'font/woff',woff2:'font/woff2',png:'image/png',svg:'image/svg+xml',html:'text/html; charset=utf-8'};
const files={},hash=createHash('sha256');
for(const path of fs.readdirSync(input,{recursive:true}).sort()){
 const name='/'+path.replaceAll('\\','/'),type=types[name.split('.').pop()];
 if(!type)continue;
 const data=fs.readFileSync(input+name);
 hash.update(name).update(data);
 files[name]=[type,seal(key,data,name)];
}
const build=hash.digest('hex').slice(0,16);
assert(files['/index.html']&&Object.keys(files).length>200);
const config={build,emails,wrap,files,expires:Date.now()+14*86400000};
const source=fs.readFileSync(new URL('gate.mjs',import.meta.url),'utf8')+'\nconst config='+JSON.stringify(config)+';\n';
fs.mkdirSync(out,{recursive:false});
fs.writeFileSync(out+'/_worker.js',source);
fs.writeFileSync(out+'/404.html','Private QA');
fs.writeFileSync(out+'/_routes.json',JSON.stringify({version:1,include:['/*'],exclude:[]}));
const worker=(await import(pathToFileURL(out+'/_worker.js'))).default;
const site='https://dev.thetibu.in';
const fetchQA=(p,cookie='',host=site)=>worker.fetch(new Request(host+p,{headers:{cookie,accept:'text/html'}}));
const login=(email,pass,origin=site)=>{let body=new URLSearchParams({email,pass}).toString();return worker.fetch(new Request(site+'/__qa',{method:'POST',body,headers:{origin,'content-length':String(body.length),'content-type':'application/x-www-form-urlencoded'}}))};
for(const [i,email] of emails.entries()){
 assert.equal((await login(email,passes[1-i])).status,403);
 assert.equal((await login(email,passes[i],'https://example.invalid')).status,403);
 const r=await login(email,passes[i]);assert.equal(r.status,204);
 const c=r.headers.get('set-cookie').split(';')[0];
 for(const p of Object.keys(files)){
 const a=await fetchQA(p,c);assert.equal(a.status,200);
 assert(Buffer.from(await a.arrayBuffer()).equals(fs.readFileSync(input+p)));
 }
 for(const p of ['/','/seller','/admin','/auth/callback','/reset-password','/terms','/privacy']){
 assert.equal((await fetchQA(p)).status,401);
 assert.equal((await fetchQA(p,c,'https://tibu-dev-qa.pages.dev')).status,403);
 assert.equal((await fetchQA(p,c)).status,200);
 }
}
console.log('Protected build',build,'assets',Object.keys(files).length,'two tester passes validated. Expiry',new Date(config.expires).toISOString());
