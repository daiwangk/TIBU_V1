/** Build a self-contained review of the real shell, using only local mock data. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'vite';

const [tools, directory] = process.argv.slice(2);
const name = 'Welcome';
await mkdir(directory, { recursive: true });
const file = resolve(directory, 'Tibu-' + name + '.html');
const fixtures = {
  name: 'shell-offline-review',
  enforce: 'pre',
  transform(code, id) {
    const path = id.replaceAll('\\', '/');
    // Two file-only fixture profiles. The normal artifact stays a guest.
    // No Supabase session, browser credentials, real seller or network writes.
    if (path.endsWith('/src/app/authSync.js')) {
      return code.replace('syncSession(null);', "syncSession(document.documentElement.hasAttribute('data-offline-saves') ? { userId:'local-buyer', email:'review@example.invalid' } : null);");
    }
    if (path.endsWith('/src/services/mock/index.js')) {
      return code.replace('export const getSavedIds = unavailable;', `
        const ids = { productIds: products.slice(0,4).map(p=>p.id), businessIds: businesses.slice(0,3).map(b=>b.id) };
        export async function getSavedIds() { return { ...ids }; }
      `).replace('export const setSaved = unavailable;', `
        export async function setSaved({ kind, id, saved }) {
          const key = kind + 'Ids';
          const remaining = ids[key].filter(item => item !== id);
          ids[key] = saved ? [id, ...remaining] : remaining;
        }
      `).replace('export const getMe = unavailable;', "export const getMe = async () => ({id:'local-buyer', fullName:'Offline reviewer',email:'review@example.invalid', role:'customer',...profilePatch});")
        .replace('export const getUnreadCounts = unavailable;', 'export const getUnreadCounts = async () => ({notifications:0, enquiries:0});')
        .replace('export const listSavedProducts = unavailable;', 'export const listSavedProducts = async () => {const mode=new URLSearchParams(location.hash.split("?")[1]).get("case"); if(mode==="loading")return new Promise(()=>{}); if(mode==="empty")return []; if(mode==="error"&&!failedOnce){failedOnce=true;throw new AppError("config","Offline");} return products.filter(p => ids.productIds.includes(p.id));};')
        .replace('export const listSavedBusinesses = unavailable;', 'export const listSavedBusinesses = async () => businesses.filter(b => ids.businessIds.includes(b.id));')
        .replace('export const listMyThreads = unavailable;', `
          const profilePatch={};
          let failedOnce=false;
          let readAt=null;
          const now=new Date().toISOString();
          const thread={id:'review',businessName:businesses[0].name,businessSlug:businesses[0].slug,
            businessLogoUrl:businesses[0].logoUrl, unreadCount:0, lastMessageAt:now, lastMessagePreview:'Yes, we can do that.'};
          const messages=[{id:'a',fromMe:true,body:'Could I customise the colour?',createdAt:now},{id:'b',fromMe:false,body:thread.lastMessagePreview,createdAt:now}];
          export const listMyThreads=async()=>[thread];
        `)
        .replace('export const getThread = unavailable;', 'export const getThread=async()=>({thread,messages:[...messages]});')
        .replace('export const sendMessage = unavailable;', 'export const sendMessage=async({body})=>{const message={id:String(messages.length),body,fromMe:true,createdAt:new Date().toISOString()};messages.push(message);return message;};')
        .replace('export const listRecent = emptyActivity;', "export const listRecent=async()=>products.slice(0,4).map(product=>({kind:'product',product,viewedAt:now}));")
        .replace('export const listConnected = emptyActivity;', "export const listConnected=async()=>businesses.slice(0,3).map(business=>({business,channel:'call',contactedAt:now}));")
        .replace('export const listNotifications = unavailable;', "export const listNotifications=async()=>[{id:'one',type:'enquiry_reply',title:thread.businessName,body:thread.lastMessagePreview,createdAt:now,readAt,link:'/enquiries/review'}];")
        .replace('export const markNotificationsRead = unavailable;', 'export const markNotificationsRead=async()=>{readAt=now;};')
        .replace('export const updateMe = unavailable;', 'export const updateMe=async patch=>Object.assign(profilePatch,patch);');
    }
    if (path.endsWith('/src/pages/home/HomePrompts.jsx')) return code.replace("window.location.pathname === '/'", 'true');
    if (path.endsWith('/src/services/mock/accountDeletion.js')) return code.replace('return false;', 'return true;');
    if (path.endsWith('/src/App.jsx')) return code.replaceAll('BrowserRouter', 'HashRouter');
    if (path.endsWith('/src/pages/home/HomeHero.jsx')) return code.replace('/home-market.svg#market', '#market');
    if (path.endsWith('/src/services/mock/fixtures.js')) return code + `
      const featured = [
        ['berry-bakes-strawberry-cupcakes', cakesPhoto, 'Strawberry cream cake', 1250],
        ['crochet-by-sarah-crochet-flowers', crochetPhoto, 'Crochet flower bouquet', 850],
        ['pearl-bloom-pearl-earrings', jewelleryPhoto, 'Pearl drop earrings', 640],
        ['aura-candles-vanilla-soy-candle', candlesPhoto, 'Vanilla soy candle', 350],
      ];
      for (const [index,[id,url,name,price]] of featured.entries()) {
        const product = products.find(p => p.id === id);
        if (!product) throw Error('Missing local listing ' + id);
        const shop = businesses.find(b => b.id === product.businessId);
        shop.logoUrl = index === 0 ? null : url;
        shop.bannerUrl = url;
        if (index === 0) product.description = 'Strawberry sponge layered with whipped cream and fresh berries.';
        Object.assign(product, { imageUrl: url, images: [{ id, url, position: 0 }], name, price,
          createdAt: new Date(BASE_DATE + (4 - index) * 60000).toISOString() });
      }
      // Browser-only ratio fixtures for the offline gallery audit.
      if (globalThis.__reviewGallery) {
        const product = products.find(p => p.id === featured[0][0]);
        product.images = globalThis.__reviewGallery.map((url,position) => ({ id:'review-'+position, url, position }));
        product.imageUrl = product.images[0].url;
      }
      products.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    `;
  },
};

const { output } = await build({
  root: process.cwd(), mode: 'mock', envDir: false, publicDir: false, logLevel: 'error',
  define: { 'import.meta.env.VITE_FEATURES_ACCOUNT_DELETION': '"true"', 'import.meta.env.VITE_DATA_SOURCE': '"mock"', 'import.meta.env.VITE_SENTRY_DSN': '""' },
  plugins: [fixtures],
  build: {
    write: false, cssCodeSplit: false, assetsInlineLimit: 1000000,
    rolldownOptions: { input: resolve('src/main.jsx'), output: { codeSplitting: false } },
  },
});
const chunks = output.filter(item => item.type === 'chunk');
assert.equal(chunks.length, 1);
assert(chunks[0].moduleIds.some(id => id.endsWith('/mock/fixtures.js')));
let js = chunks[0].code;
const types = { jpg: 'image/jpeg', webp: 'image/webp', css: 'text/css', woff2: 'font/woff2', svg: 'image/svg+xml' };
for (const item of output) {
  if (item.type === 'chunk') continue;
  const type = types[item.fileName.split('.').pop()];
  if (type) js = js.replaceAll('/' + item.fileName, 'data:' + type + ';base64,' + Buffer.from(item.source).toString('base64'));
}
const css = output.filter(item => item.fileName.endsWith('.css') && !item.fileName.includes('home-polish'))
  .map(item => item.source).join('\n');
assert(css.length > 100);
const geometry = (await readFile('index.html','utf8')).match(/<style data-home-geometry>[\s\S]*?<\/style>/)?.[0];
assert(geometry);
const sprite = (await readFile('public/home-market.svg', 'utf8')).replace('<svg ', '<svg width="0" height="0" aria-hidden="true" ');
await writeFile(file, `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'">
<title>Tibu · ${name}</title>${geometry}<style>${css}</style></head><body>${sprite}<div id="root"></div>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`);

{
  const html = await readFile(file, 'utf8');
  await writeFile(join(directory, 'Tibu-Buyer.html'), html.replace('<html lang=', '<html data-offline-saves lang='));
}
const req = createRequire(createRequire(resolve(tools, 'package.json')).resolve('lighthouse'));
const { launch } = await import(pathToFileURL(req.resolve('puppeteer-core')));
const browser = await launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message.slice(0, 140)));
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push('Unexpected network access'); });
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text().slice(0, 140)); });

  const buyer=join(directory,'Tibu-Buyer.html');
  const go=async (route,member=false)=>{
    await page.goto('about:blank');
    await page.goto(pathToFileURL(member?buyer:file).href+(route?'#'+route:''));
  };
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const report=msg=>process.stdout.write(msg+'\n');
  const check=async (name,width,capture=true)=>{
    await page.evaluate(()=>document.fonts.ready);
    await wait(320);
    const overflow=await page.evaluate(()=>[...document.querySelectorAll('html,dialog[open]')].some(x=>x.scrollWidth>x.clientWidth+1));
    if(overflow)report('Overflow details '+JSON.stringify(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(x=>x.getBoundingClientRect().right>innerWidth+1).slice(0,7).map(x=>[x.tagName,x.className,x.getBoundingClientRect().right]))));
    if(overflow)errors.push('overflow '+name+' '+width);
    if(!capture)return;
    const data=await page.screenshot({type:'jpeg',quality:84,path:join(directory,name+'-'+width+'.jpg'),encoding:'base64'});
    if(width===390 || width===1440)for(const part of data.match(/.{1,12000}/g))report('Shot '+name+'-'+width+' '+part);
  };
  const widths=[320,360,375,390,393,412,430,767,768,1023,1024,1280,1440,1536,1920];
  const journeys=[
    ['Login','/login','input[type=email]'],['Signup','/signup','input[type=email]'],['Recovery','/forgot-password','input[type=email]'],
    ['Profile','/profile','[aria-label="Edit profile"]'],['Edit','/profile/edit','form'],
    ['Products','/saved','.product-link'],['Businesses','/saved?tab=businesses','.business-link'],
    ['Recent','/recent','main li'],['Connected','/connected','main li'],
    ['Inbox','/enquiries','a[href*="enquiries/review"]'],['Thread','/enquiries/review','textarea'],
    ['Settings','/profile/settings','[data-buyer=account] main section button'],['Reset','/reset-password','input[type=password]'],
    ['Updates','/notifications','main button'],['Preferences','/notifications/settings','[role=switch]']
  ];
  await page.setViewport({width:390,height:844,hasTouch:true,isMobile:true});
  await go('');
  await page.evaluate(()=>localStorage.removeItem('tibu.welcome.v1'));
  await page.reload();
  const frames=[];
  const cdp=await page.createCDPSession();
  cdp.on('Page.screencastFrame',e=>{
    frames.push([e.metadata.timestamp,e.data]);
    void cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId});
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:85});
  await page.waitForSelector('dialog[open] .welcome-next');
  for(const name of ['Logo','Desserts','Handmade','Fashion']){
    await check(name,390);
    await page.tap('.welcome-next');
  }
  await page.waitForSelector('dialog[open]',{hidden:true});
  await page.reload();
  await page.waitForSelector('.hero-action');
  await wait(400);
  assert.equal(await page.$('dialog[open]'),null);
  report('PASS completion persisted');
  await page.evaluate(()=>localStorage.removeItem('tibu.welcome.v1'));
  for(const [i,[name,route,ready]] of journeys.entries()){
    await go(route,i>=3);
    try{
      await page.waitForSelector(ready,{visible:true});
      assert.equal(await page.$('.welcome-dialog[open]'),null);
      await check(name,390);
      report('PASS '+name);
      if(name==='Products'||name==='Businesses'){
        const count=await page.$$eval(ready,x=>x.length);
        const card=await page.$('article');
        const rect=await card.boundingBox();
        if(name==='Products'){
          const y=Math.round(rect.y+70),x=Math.round(rect.x+rect.width-20);
          await page.touchscreen.touchStart(x,y);
          await page.touchscreen.touchMove(x-100,y);
          await page.touchscreen.touchEnd();
        }else{
          await page.focus('article .save-button');
          await page.keyboard.press('Enter');
        }
        await page.waitForFunction(()=>[...document.querySelectorAll('[data-sonner-toast] button')].some(b=>b.textContent==='Undo'));
        assert.equal(await page.$$eval(ready,x=>x.length),count-1);
        await page.evaluate(()=>[...document.querySelectorAll('[data-sonner-toast] button')].find(b=>b.textContent==='Undo').click());
        await page.waitForFunction((s,n)=>document.querySelectorAll(s).length===n,{},ready,count);
        report('PASS removal and Undo '+name);
      }
      if(name==='Updates'){
        await page.click('.page-header-actions button');
        await page.waitForSelector('[data-unread]',{hidden:true});
      }
      if(name==='Preferences'){
        await page.tap(ready);
        await page.waitForFunction(()=>document.body.innerText.includes('Preferences saved'));
        assert.equal(await page.$eval(ready,e=>e.getAttribute('aria-checked')),'false');
      }
      if(name==='Inbox'){await page.tap(ready);await page.waitForSelector('textarea');await wait(380);}
      if(name==='Thread'){await page.type('textarea','Thank you!');await wait(300);}
    }catch(e){report('FAILED '+name+' '+e.message+' '+(await page.evaluate(()=>document.body.innerText)).slice(0,160));errors.push(name);}
  }
  await cdp.send('Page.stopScreencast');
  if(frames.length){
  const movie=join(directory,'Tibu-F4.webm');
  const output=await page.evaluate(async shots=>{
    const canvas=document.createElement('canvas');
    canvas.width=390;canvas.height=844;
    const ctx=canvas.getContext('2d');
    const stream=canvas.captureStream(30);
    const rec=new MediaRecorder(stream,{mimeType:'video/webm',videoBitsPerSecond:3500000});
    const parts=[];
    rec.ondataavailable=e=>parts.push(e.data);
    const done=new Promise(resolve=>rec.onstop=resolve);
    const start=performance.now();
    for(const [time,src] of shots){
      const img=new Image();
      img.src='data:image/jpeg;base64,'+src;
      await img.decode();
      await new Promise(r=>setTimeout(r,Math.max(0,start+(time-shots[0][0])*1000-performance.now())));
      ctx.drawImage(img,0,0,390,844);
      if(rec.state==='inactive')rec.start();
    }
    await new Promise(r=>setTimeout(r,600));
    rec.stop();await done;
    const reader=new FileReader();
    const result=new Promise(r=>reader.onload=()=>r(reader.result));
    reader.readAsDataURL(new Blob(parts));
    return result;
  },frames);
  await writeFile(movie,Buffer.from(output.split(',')[1],'base64'));


  report('Recording frames '+frames.length);
  }
  await go('');
  await page.waitForSelector('.welcome-dialog[open] .welcome-next');
  await page.tap('.welcome-skip');
  assert.equal(await page.evaluate(()=>localStorage.getItem('tibu.welcome.v1')), 'done');
  report('PASS Skip');

  await go('/login');
  await page.waitForSelector('input[type=email]');
  await page.type('input[type=email]','unfinished');
  await page.click('button[type=submit]');
  await page.waitForSelector('[aria-invalid=true]');
  assert.equal(await page.$eval('input[type=email]',e=>e.value),'unfinished');
  await check('Validation',390);
  await go('/reset-password');
  await page.waitForFunction(()=>document.body.innerText.includes('Link not valid'));
  await check('Expired',390);
  report('PASS invalid login retains input and expired recovery can restart');
  await go('/profile/settings',true);
  await page.waitForSelector('[data-buyer=account] main section button');
  await page.click('[data-buyer=account] main section button');
  await page.waitForSelector('input[name=confirmation]');
  assert(await page.$eval('button[type=submit]',e=>e.disabled));
  await check('Account',390);
  await page.click('[data-buyer=account] form button[type=button]');
  assert.equal(await page.$('input[name=confirmation]'),null);
  report('PASS account warning and cancel without deletion');
  for(const [mode,ready] of [['loading','[aria-label="Loading saved products"]'],['empty','.marketplace-empty'],['error','.state-layout [role=alert]']]){
    await go('/saved?case='+mode,true);
    await page.waitForSelector(ready,{timeout:12000});
    await check('Saved-'+mode,390);
    if(mode==='error'){
      await page.click('.state-layout button');
      await page.waitForSelector('.product-link');
    }
    report('PASS Saved '+mode);
  }
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  for(const width of widths){
    await page.setViewport({width,height:width>=768?940:844,isMobile:width<768,hasTouch:true});
    await page.evaluate(()=>localStorage.removeItem('tibu.welcome.v1'));
    await go('');
    await page.waitForSelector('.welcome-dialog[open] .welcome-next');
    assert.equal(await page.$eval('.welcome-symbol',e=>getComputedStyle(e).animationName),'none');
    if(width===1440)await check('Logo',width);
    await page.keyboard.press('ArrowRight');
    await check('Desserts',width,width===1440);
    await page.keyboard.press('Escape');
    await page.waitForSelector('dialog[open]',{hidden:true});
    for(const [i,[name,route,ready]] of journeys.entries()){
      if(errors.includes(name))continue;
      await go(route,i>=3);
      await page.waitForSelector(ready,{visible:true});
      if(width===320)await page.evaluate(()=>{document.documentElement.style.fontSize='200%';});
      await check(name,width,[768,1440].includes(width));
    }
    report('Checked '+width);
  }
  await writeFile(join(directory,'Review.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TIBU · Buyer review</title><style>body{max-width:48rem;margin:auto;padding:1.25rem;background:#fffaf6;color:#5a2348;font:1rem/1.5 system-ui}h1{font:700 2rem Georgia}nav{display:flex;flex-wrap:wrap;gap:.75rem}a{background:white;color:inherit;border:1px solid #ead6de;border-radius:1.25rem;padding:.85rem 1.2rem;text-decoration:none}a:focus-visible,a:hover{background:#5a2348;color:white}video{max-width:100%;max-height:65vh;border-radius:1rem}</style><h1>TIBU · F4</h1><p>Local review only. Use fictional information. No real credentials, account deletion, email or server writes. Reload to reset local buyer changes.</p><nav><a href="Tibu-Welcome.html">First visit</a><a href="Tibu-Buyer.html">Buyer Home</a>${journeys.map(([name,route],i)=>'<a href="Tibu-'+(i<3?'Welcome':'Buyer')+'.html#'+route+'">'+name+'</a>').join('')}</nav><h2>Saved states</h2><nav>${['loading','empty','error'].map(s=>'<a href="Tibu-Buyer.html#/saved?case='+s+'">'+s+'</a>').join('')}</nav><h2>Walkthrough</h2><video controls playsinline src="Tibu-F4.webm"></video></html>`);
  report(JSON.stringify(errors.slice(0,20)));
  assert.equal(errors.length,0);
} finally {await browser.close();}
