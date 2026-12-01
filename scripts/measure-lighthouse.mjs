import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';

const [toolsDirectory, appDirectory] = process.argv.slice(2);
const root = resolve(appDirectory);
const scratch = await mkdtemp(join(tmpdir(), 'tibu-g2b-measure-'));
const fromApp = createRequire(join(root, 'package.json'));
const fromTools = createRequire(resolve(toolsDirectory, 'package.json'));
const lhPath = fromTools.resolve('lighthouse');
const fromLh = createRequire(lhPath);
const { default: lighthouse } = await import(pathToFileURL(lhPath));
const { launch } = await import(pathToFileURL(fromLh.resolve('chrome-launcher')));
const { connect } = await import(pathToFileURL(fromLh.resolve('puppeteer-core')));
const { build } = await import(pathToFileURL(fromApp.resolve('vite')));
const zip = (input) => gzipSync(input).length;
const print = (tag, obj) => console.log(tag+' '+JSON.stringify(obj));
const routes = {
  Home: '/',
  Search: '/search?q=candle',
  Product: '/p/aura-candles-vanilla-soy-candle',
};
const service = 'src/services/index.js';
const adapter = 'src/services/supabase/index.js';
const app = 'src/App.jsx';
const index = 'src/index.css';
const sheet = 'src/components/LoginSheet.jsx';
const code = Object.fromEntries(await Promise.all([service,adapter,app,index,sheet].map(async (p) => [p,await readFile(join(root,p),'utf8')])));

function serviceCandidate(names) {
  let entry = code[service], barrel = code[adapter];
  for (const feature of names) {
    const rx = new RegExp("^import \\{\\n([^}]+)\\} from './"+feature+"\\.js';\\n",'m');
    const match = barrel.match(rx);
    if (!match) throw Error('Adapter import block missing '+feature);
    const functions = match[1].split(',').map(s=>s.trim()).filter(Boolean);
    const saved = new Set(functions);
    barrel = barrel.replace(rx,'').replace(/^export \{([^}]+)\};\n/gm,(text, exports) =>
      exports.split(',').map(s=>s.trim()).filter(Boolean).every(s=>saved.has(s))?'':text);
    for (const name of functions) entry = entry.replace(new RegExp('^  '+name+',\\n','m'),'');
    entry += '\nconst load' + feature + " = () => useSupabase ? import('./supabase/" + feature + ".js') : Promise.resolve(mock);\n";
    entry += functions.map((name)=>'export const '+name+' = async (...args) => (await load'+feature+'()).'+name+'(...args);\n').join('');
  }
  return {[service]:entry,[adapter]:barrel};
}
const lazyFull = code[app].replace("import { lazy, Suspense } from 'react';", "import { lazy, Suspense, useEffect } from 'react';").replace("import LoginSheet from './components/LoginSheet';",
  "import { handlePendingStorageEvent, useLoginGateStore } from './stores/loginGate';\nconst LazyLoginSheet = lazy(() => import('./components/LoginSheet'));\nfunction LoginSheet() {\n  const open = useLoginGateStore((state) => state.open);\n  useEffect(() => { window.addEventListener('storage', handlePendingStorageEvent); return () => window.removeEventListener('storage', handlePendingStorageEvent); }, []);\n  return open && <Suspense fallback={null}><LazyLoginSheet /></Suspense>;\n}");
if (lazyFull === code[app]) throw Error('LoginSheet import missing');
const login = code[sheet];
const widget = 'src/components/G2bMeasuredLoginBody.jsx';
const content = login.slice(login.indexOf('      <div className="px-screen pb-6">'),login.lastIndexOf('    </Sheet>'));
if (!content.includes('LoginForm')) throw Error('Login sheet body not found');
const bodyFile = [
  "import { lazy, Suspense } from 'react';",
  "import Button from './ui/Button';",
  "import Spinner from './ui/Spinner';",
  "const LoginForm = lazy(() => import('../pages/auth/LoginForm'));",
  "export default function G2bMeasuredLoginBody({ close, createAccount, visible }) { return (",
  content,"); }",
].join('\n');
const eagerFrame = login.replace("import Button from './ui/Button';\n",'')
  .replace("import Spinner from './ui/Spinner';\n",'')
  .replace(/const LoginForm = lazy\([^\n]*/,"const LazyBody = lazy(() => import('./G2bMeasuredLoginBody'));")
  .replace(content,'      {visible && <Suspense fallback={null}><LazyBody close={close} createAccount={createAccount} visible={visible} /></Suspense>}\n');
const variants = {
  baseline: {},
  seller:serviceCandidate(['seller']),
  admin:serviceCandidate(['admin']),
  sellerAdmin:serviceCandidate(['seller','admin']),
  loginSheet:{[app]:lazyFull,[sheet]:login.replace('useEffect }', '}').replace('handlePendingStorageEvent, ', '').replace(/  \/\/ Another tab[^\n]*\n  useEffect[\s\S]+?\}, \[\]\);\n\n/,'')},
  loginBody:{[sheet]:eagerFrame,[widget]:bodyFile},
  adaptersBody:{...serviceCandidate(['seller','admin']),[sheet]:eagerFrame,[widget]:bodyFile},
  withoutCaveat:{[index]:code[index].replace('@import "@fontsource/caveat/600.css";','')+'\n.tagline { font-family: var(--font-body); }\n'},
  oneHeadingWeight:{[index]:code[index].replace('@import "@fontsource/nunito/900.css";','')+'\n.wordmark-name { font-weight: 800; }\n'},
  latinSubsets:{[index]:code[index].replace(/@import "(@fontsource\/(?:nunito(?:-sans)?|caveat))\/(\d+)\.css";/g,
    (_,family,weight)=>'@import "'+family+'/latin-'+weight+'.css";\n@import "'+family+'/latin-ext-'+weight+'.css";')},
};
const productionEnv = {
  VITE_DATA_SOURCE:'supabase', VITE_SUPABASE_URL:'https://supabase.example.invalid',
  VITE_SUPABASE_ANON_KEY:'size-measurement-placeholder', VITE_SITE_URL:'https://tibu.example.invalid',
  VITE_SENTRY_DSN:'size-measurement-placeholder',
};
Object.assign(process.env,productionEnv);
const mockDefine = {
  'import.meta.env.PROD':'false',
  'import.meta.env.VITE_DATA_SOURCE':'"mock"',
  'import.meta.env.VITE_SENTRY_DSN':'""',
};

async function fixture(name, mock, mutate) {
  const changes = variants[name];
  const outDir = join(scratch,name+(mock?'-mock':'-prod'));
  for (const [p,c] of Object.entries(changes)) await writeFile(join(root,p),c);
  try {
    const opts = {root,envDir:false,logLevel:'error',build:{manifest:true,outDir,write:mock},
      ...(mock?{define:mockDefine}:{}), ...(mutate?{plugins:[mutate]}:{})};
    const { output } = await build(opts);
    const manifest = JSON.parse(output.find(a=>a.fileName==='.vite/manifest.json').source);
    const assets = new Map(output.map(a=>[a.fileName,a]));
    return {manifest,assets,outDir};
  } finally {
    for (const p of Object.keys(changes)) {
      if (p in code) await writeFile(join(root,p),code[p]);
      else await rm(join(root,p),{force:true});
    }
  }
}

function imports(info, key, into = new Set()) {
  if(into.has(key)) return into;
  into.add(key);
  for(const child of info.manifest[key].imports??[]) imports(info,child,into);
  return into;
}

function entryFiles(info) {
  const entries = new Set();
  for(const [key,item] of Object.entries(info.manifest)) if(item.isEntry) imports(info,key,entries);
  return [...entries].map(k=>info.manifest[k].file);
}

function sizes(info) {
  const entry = new Set(entryFiles(info));
  const summary = {initial:0,lazy:0,css:0,woff2:0,woff:0,nFonts:0,chunks:[]};
  for(const a of info.assets.values()) {
    if(a.type==='chunk'){
      const bytes=zip(a.code);
      if(entry.has(a.fileName)){
        summary.initial+=bytes;
        summary.chunks.push([a.fileName,bytes]);
      } else summary.lazy+=bytes;
    } else if(a.fileName.endsWith('.css')) summary.css+=zip(a.source);
    else if(a.fileName.endsWith('.woff2')) {summary.woff2+=a.source.length;summary.nFonts++;}
    else if(a.fileName.endsWith('.woff')) {summary.woff+=a.source.length;summary.nFonts++;}
  }
  summary.chunks.sort((a,b)=>b[1]-a[1]);
  return summary;
}

function family(id) {
  if(id.includes('/node_modules/')){
    const part=id.split('/node_modules/').at(-1);
    return part.split('/').slice(0,part.startsWith('@')?2:1).join('/');
  }
  if(id.startsWith(root+'/')) return id.slice(root.length+1);
  return id;
}
function moduleInventory(info) {
  const entry=Object.values(info.manifest).find(x=>x.isEntry).file;
  const chunk=info.assets.get(entry);
  const groups=new Map();
  for(const [id,m] of Object.entries(chunk.modules)){
    const key=family(id.replaceAll('\\','/'));
    const item=groups.get(key)??{codes:[],rendered:0,n:0};
    const rendered=m.code;
    if(typeof rendered==='string'&&rendered) item.codes.push(rendered);
    item.rendered+=m.renderedLength;
    item.n++;
    groups.set(key,item);
  }
  const rows=[...groups.entries()].map(([id,v])=>[id,v.rendered,v.codes.length?zip(v.codes.join('\n')):null,v.n]);
  print('ENTRY_INVENTORY',{entry,bytes:zip(chunk.code),rows:rows.sort((a,b)=>b[1]-a[1])});
}
const prod = {};
try {
  for(const name of Object.keys(variants)){
    prod[name]=await fixture(name,false);
    print('PROD',{name,...sizes(prod[name])});
  }
  moduleInventory(prod.baseline);
  if (sizes(prod.baseline).initial !== 235032) throw Error('Baseline did not match a046410 budget');
} catch(error) {
  await rm(scratch,{recursive:true,force:true});
  throw error;
}

const mime = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.woff':'font/woff',
  '.woff2':'font/woff2','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.avif':'image/avif'};
const routeKey = {
  Search:'src/pages/search/SearchPage.jsx',
  Product:'src/pages/product/ProductPage.jsx',
};
const routeName = (pathname) => pathname==='/search'?'Search':pathname.startsWith('/p/')?'Product':'Home';
const heroFont = (info) => [...info.assets.keys()].find((f)=>/\/nunito-latin-800-normal-.*\.woff2$/.test(f));
function matched(info, name) {
  if(!routeKey[name]) return [];
  if(!info.manifest[routeKey[name]]) throw Error('Route manifest key missing '+name);
  const initial = new Set(entryFiles(info));
  return [...imports(info,routeKey[name])].map((id)=>info.manifest[id].file).filter(f=>!initial.has(f));
}
function withHints(html, info, name, kind) {
  let links = [];
  if(kind==='route') links = matched(info,name).map((f)=>'<link rel="modulepreload" crossorigin href="/'+f+'">');
  if(kind==='font' && name==='Home') {
    const font = heroFont(info);
    if(!font) throw Error('LCP heading font missing');
    links = ['<link rel="preload" as="font" type="font/woff2" crossorigin href="/'+font+'">'];
  }
  return links.length?html.replace('</head>',links.join('\n')+'\n</head>'):html;
}
const prodHtml = String(prod.baseline.assets.get('index.html').source);
for(const [name,kind] of [['Home','route'],['Search','route'],['Product','route'],['Home','font']]){
  const next=withHints(prodHtml,prod.baseline,name,kind);
  print('HINT_BYTES',{name,kind,rawDelta:Buffer.byteLength(next)-Buffer.byteLength(prodHtml),
    gzipBefore:zip(prodHtml),gzipAfter:zip(next),jsDelta:0,files:kind==='route'?matched(prod.baseline,name):[heroFont(prod.baseline)]});
}

function serve(info, kind) {
  const cache = new Map();
  return createServer(async (req,res)=>{
    const pathname = new URL(req.url,'http://127.0.0.1').pathname;
    const isAsset=Boolean(extname(pathname));
    const file=resolve(info.outDir,'.'+(isAsset?pathname:'/index.html'));
    if(!file.startsWith(info.outDir+sep)) return res.writeHead(404).end();
    try {
      const key=isAsset?file:routeName(pathname);
      if(!cache.has(key)){
        const type=extname(file);
        let raw=await readFile(file);
        if(!isAsset && kind)raw=Buffer.from(withHints(raw.toString(),info,routeName(pathname),kind));
        cache.set(key,{raw,zipped:['.html','.css','.js','.svg'].includes(type)?gzipSync(raw):null,type});
      }
      const {raw,zipped,type}=cache.get(key);
      res.setHeader('content-type',mime[type]??'application/octet-stream');
      res.setHeader('cache-control','no-store');
      if(zipped && /\bgzip\b/.test(req.headers['accept-encoding']??'')){
        res.setHeader('content-encoding','gzip');
        return res.end(zipped);
      }
      res.end(raw);
    }catch{res.writeHead(404).end();}
  });
}
async function listen(server){
  await new Promise((done,fail)=>{server.once('error',fail);server.listen(0,'127.0.0.1',done)});
  return 'http://127.0.0.1:'+server.address().port;
}
const ready = {Home:'h1#home-title',Search:'main article.relative',Product:'main h1'};
const matchVisible = {
  Home:'Find your next favourite',
  Search:'Vanilla Soy Candle',
  Product:'Vanilla Soy Candle',
};
const assetKind=(path)=>path.endsWith('.js')?'js':path.endsWith('.css')?'css':/\.woff2?$/.test(path)?'fonts':null;
function count(resources, till=Infinity) {
  const before = {js:0,css:0,fonts:0,bytes:{js:0,css:0,fonts:0}};
  for(const x of resources){
    const kind=assetKind(x.file);
    if(!kind || x.start>till) continue;
    before[kind]++;
    before.bytes[kind]+=x.bytes??0;
  }
  return before;
}
function routeChain(info, route, rows) {
  if(!routeKey[route]) return {};
  const wanted = new Set(matched(info,route));
  const direct=info.manifest[routeKey[route]].file;
  const found=rows.filter(r=>wanted.has(r.file));
  const start=found.find(r=>r.file===direct)?.start;
  const end=Math.max(...found.map(r=>r.end));
  return {routeStart:start,routeEnd:Number.isFinite(end)?end:null,found:found.length};
}

const mocks={};
let chrome,browser;
const servers = new Map();
const urls = {};
async function setup(name, info, kind) {
  const server=serve(info,kind);
  servers.set(name,server);
  urls[name]=await listen(server);
}
async function openPage(name, route, width) {
  const ctx=await browser.createBrowserContext();
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror', (error)=>errors.push(error.message));
  await page.setViewport({width,height:844,isMobile:width<768,hasTouch:width<768,deviceScaleFactor:1});
  await page.evaluateOnNewDocument(()=>{
    globalThis.g2bLcp=[];
    new PerformanceObserver((entries)=>{
      for(const e of entries.getEntries())globalThis.g2bLcp.push({time:e.startTime,text:e.element?.textContent?.trim().slice(0,90)});
    }).observe({type:'largest-contentful-paint',buffered:true});
  });
  try{
    await page.goto(urls[name]+routes[route],{waitUntil:'domcontentloaded',timeout:15000});
    await page.waitForSelector(ready[route],{timeout:9000});
    await page.waitForFunction((txt)=>document.querySelector('main')?.innerText.includes(txt),{timeout:9000},matchVisible[route]);
    return {page,ctx,errors};
  }catch(error){await ctx.close();throw error;}
}
async function fontUse(page) {
  const client=await page.createCDPSession();
  try {
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const { root: dom }=await client.send('DOM.getDocument');
    const examples=await page.evaluate(()=>{
      const groups={};
      const list=[];
      for(const node of document.querySelectorAll('body *')){
        const text=[...node.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim();
        if(!text) continue;
        const rect=node.getBoundingClientRect(), v=getComputedStyle(node);
        if(!rect.width || !rect.height || v.visibility==='hidden' || node.closest('dialog:not([open]),.skip-link,[hidden]')) continue;
        const top=rect.top<innerHeight&&rect.bottom>0&&rect.left<innerWidth&&rect.right>0;
        const family=v.fontFamily.split(',')[0].replaceAll('"','');
        const key=[family,v.fontWeight,top,text.includes('₹')].join('|');
        groups[key]=(groups[key]??0)+1;
        if(groups[key]>2)continue;
        node.dataset.g2bSample=String(list.length);
        list.push({text:text.slice(0,80),family,weight:v.fontWeight,aboveFold:top,rupee:text.includes('₹')});
      }
      return list;
    });
    for(const [i,item] of examples.entries()){
      const {nodeId}=await client.send('DOM.querySelector',{nodeId:dom.nodeId,selector:'[data-g2b-sample="'+i+'"]'});
      if(nodeId){
        const {fonts}=await client.send('CSS.getPlatformFontsForNode',{nodeId});
        item.used=fonts.filter(f=>f.glyphCount>0).map(f=>[f.familyName,f.postScriptName,f.isCustomFont,f.glyphCount]);
      }
    }
    return examples;
  } finally {await client.detach();}
}
async function actual(name, route, width, fonts=false) {
  const {page,ctx,errors}=await openPage(name,route,width);
  try {
    await page.evaluate(()=>document.fonts.ready);
    await new Promise(done=>setTimeout(done,fonts?850:450));
    const data=await page.evaluate(()=>{
      const resources=performance.getEntriesByType('resource').map(x=>({
        file:new URL(x.name).pathname.slice(1),start:Math.round(x.startTime),end:Math.round(x.responseEnd),bytes:x.encodedBodySize,
      }));
      return {resources,lcp:globalThis.g2bLcp.at(-1),fcp:performance.getEntriesByName('first-contentful-paint')[0]?.startTime};
    });
    if(!Number.isFinite(data.lcp?.time)) throw Error('No observed LCP '+name+' '+route);
    const info=mocks[name]??mocks.baseline;
    return {lcp:Math.round(data.lcp.time),node:data.lcp.text,fcp:Math.round(data.fcp),
      counts:count(data.resources),beforeLcp:count(data.resources,data.lcp.time),
      chain:routeChain(info,route,data.resources),errors,
      ...(fonts?{fonts:data.resources.filter(x=>assetKind(x.file)==='fonts'),uses:await fontUse(page)}:{})};
  } finally {await ctx.close();}
}
async function gatedTap(name) {
  const {ctx,page}=await openPage(name,'Product',390);
  try {
    await page.waitForSelector('main h1');
    const requests=[];
    page.on('request',(req)=>requests.push(new URL(req.url()).pathname.split('/').at(-1)));
    const elapsed=await page.evaluate(async ()=>{
      const trigger=[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='WhatsApp');
      if(!trigger) return null;
      const start=performance.now();
      trigger.click();
      do {
        await new Promise(r=>requestAnimationFrame(r));
        const dialog=document.querySelector('dialog[open]');
        if(dialog)return Math.round(performance.now()-start);
      }while(performance.now()-start<3000);
      return null;
    });
    return {elapsed,requests};
  } finally {await ctx.close();}
}
async function simulated(name, route) {
  const {lhr}=await lighthouse(urls[name]+routes[route],{port:chrome.port,onlyCategories:['performance'],
    throttlingMethod:'simulate',blockedUrlPatterns:['https://*'],logLevel:'error'});
  if(lhr.runtimeError) throw Error(lhr.runtimeError.message);
  const lcp=lhr.audits['largest-contentful-paint'].numericValue;
  const metrics=lhr.audits.metrics.details.items[0];
  const requests=(lhr.audits['network-requests']?.details?.items??[]).map(x=>({
    file:new URL(x.url).pathname.slice(1),bytes:x.transferSize,start:x.networkRequestTime,end:x.networkEndTime,
  }));
  const info=mocks[name]??mocks.baseline;
  return {lcp:Math.round(lcp),observed:metrics.observedLargestContentfulPaint,
    cls:lhr.audits['cumulative-layout-shift'].numericValue,tbt:Math.round(lhr.audits['total-blocking-time'].numericValue),
    counts:count(requests),chain:routeChain(info,route,requests)};
}

try{
  for(const name of Object.keys(variants)){
    mocks[name]=await fixture(name,true);
    await setup(name,mocks[name]);
  }
  await setup('control',mocks.baseline);
  await setup('hints',mocks.baseline,'route');
  await setup('heroPreload',mocks.baseline,'font');
  chrome=await launch({port:9222,chromeFlags:['--headless=new','--no-sandbox','--disable-gpu',
    '--disable-dev-shm-usage','--disable-background-networking',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1']});
  browser=await connect({browserURL:'http://127.0.0.1:'+chrome.port});
  print('BROWSER',{version:await browser.version(),app:appDirectory});
  for(const width of [390,1280]){
    for(const name of ['baseline','seller','admin','sellerAdmin','loginSheet','loginBody','adaptersBody','hints','heroPreload'])
      for(const route of Object.keys(routes)){
        const fonts=name==='baseline'&&route==='Home';
        print('STARTUP',{name,route,width,...await actual(name,route,width,fonts)});
      }
    for(const name of ['withoutCaveat','oneHeadingWeight','latinSubsets']){
      print('STARTUP',{name,route:'Home',width,...await actual(name,'Home',width,true)});
    }
  }
  for(const name of ['baseline','loginSheet','loginBody']){
    try{print('GATED_TAP',{name,...await gatedTap(name)});}catch(error){print('GATED_TAP_ERROR',{name,error:error.message});}
  }
  await simulated('baseline','Home'); // Chrome warm-up; navigation caches still reset per audit.
  for(let round=1;round<=5;round++){
    const schedule=Object.keys(routes);
    const order=schedule.slice(round%3).concat(schedule.slice(0,round%3));
    for(const mode of ['live','simulated']){
      for(const route of order){
        const variant=route==='Home'?'control':'hints';
        const arms=round%2?['baseline',variant]:[variant,'baseline'];
        for(const name of arms){
          const data=mode==='live'?await actual(name,route,390):await simulated(name,route);
          print('PAIR',{round,mode,route,name,...data});
        }
      }
      for(const name of round%2?['baseline','heroPreload']:['heroPreload','baseline']){
        const data=mode==='live'?await actual(name,'Home',390):await simulated(name,'Home');
        print('FONT_PAIR',{round,mode,route:'Home',name,...data});
      }
    }
  }
} finally {
  browser?.disconnect();
  await chrome?.kill();
  for(const server of servers.values())server.close();
  await rm(scratch,{recursive:true,force:true});
}
