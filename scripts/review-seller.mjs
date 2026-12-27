/** Build a self-contained review of the real shell, using only local mock data. */
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { build } from 'vite';

const [tools, directory] = process.argv.slice(2);
const name = 'F5';
await mkdir(directory, { recursive: true });
const file = resolve(directory, 'Tibu-' + name + '.html');
const sample = await readFile('scripts/f5-fixture.txt','utf8');
const fixtures = {
  name: 'offline-seller-review', enforce: 'pre',
  transform(code, id) {
    const path = id.replaceAll('\\', '/');
    if (path.endsWith('/src/app/authSync.js')) return code.replace('syncSession(null);',
      "syncSession(location.search.includes('case=guest') ? null : {userId:'review',email:'review@example.invalid'});");
    if (path.endsWith('/src/App.jsx')) return code.replaceAll('BrowserRouter', 'HashRouter');
    if (!path.endsWith('/src/services/mock/index.js')) return;
    for (const [,key] of sample.matchAll(/export const (\w+)=/g)) {
      const stub = 'export const '+key+' = unavailable;';
      assert(code.includes(stub),key);
      code=code.replace(stub,'');
    }
    return code+'\n'+sample;
  },
};
const { output } = await build({
  root: process.cwd(), mode: 'mock', envDir: false, publicDir: false, logLevel: 'error',
  define: { 'import.meta.env.VITE_DATA_SOURCE': '"mock"', 'import.meta.env.VITE_SENTRY_DSN': '""' },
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
const appearance = (await readFile('index.html','utf8')).match(/<script>try\{document\.documentElement\.dataset\.theme=.*?<\/script>/)?.[0];
assert(appearance);
const sprite = (await readFile('public/home-market.svg', 'utf8')).replace('<svg ', '<svg width="0" height="0" aria-hidden="true" ');
await writeFile(file, `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'">
<title>Tibu · ${name}</title>${appearance}${geometry}<style>${css}</style></head><body>${sprite}<div id="root"></div>
<script>document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a&&!a.getAttribute('href').startsWith('#'))e.preventDefault()},true)</script>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`);

const journeys = [
  ['New applications','admin','/notifications'],['Resubmission','admin&again=1','/notifications'],
  ['Approval','approved','/notifications'],['Corrections','rejected','/notifications'],
  ['Unpublished shop','unpublished','/notifications'],['Nearby digest','buyer','/notifications'],
  ['Read retry','readerror','/notifications'],['Empty alerts','noalerts','/notifications'],
  ['Registration','guest','/sell'],['Start a shop','register','/sell'],
  ...Array.from({length:7},(_,i)=>['Step '+(i+1),'draft','/seller/onboarding?step='+(i+1)]),
  ['Seller home','seller','/seller'],['Edit business','seller','/seller/business'],
  ['Pending','pending','/seller'],['Unpublished','unpublished','/seller'],['Availability retry','toggle','/seller'],
  ['Inventory','seller','/seller/products'],['New product','seller','/seller/products/new'],
  ['Failed upload','upload','/seller/products/item0'],['Save retry','product','/seller/products/item0'],
  ['Photos','seller','/seller/business'],['Videos','seller','/seller/videos'],['Empty inventory','empty','/seller/products'],
  ['Inbox','seller','/seller/enquiries'],['Reply retry','reply','/seller/enquiries/review'],
  ['Notifications','seller','/notifications'],['Preferences','seller','/notifications/settings'],
  ['Admin queue','admin','/admin'],...['Pending','Live','Rejected','Unpublished'].map((label,i)=>[label+' application','admin','/admin/applications/shop'+i]),
  ['Loading','loading','/seller'],['Error recovery','error','/seller'],['Draft retry','save','/seller/onboarding?step=1'],
  ['Rejected shop','rejected','/seller/onboarding'],['Submission retry','submit','/seller/onboarding?step=7'],
];
await writeFile(join(directory,'Review.html'), `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>TIBU · F5</title>
<style>body{max-width:54rem;margin:5vh auto;padding:1.25rem;background:#fffcfa;color:#5a2348;font:1rem/1.5 system-ui}h1{font:700 2.5rem Georgia}nav{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:.8rem}a{padding:1rem;background:#fff;color:inherit;border-radius:1rem;border:1px solid #ead6de;text-decoration:none}a:is(:hover,:focus-visible){background:#5a2348;color:white}</style>
<h1>TIBU · Seller studio</h1><p>Private demonstration with fictional data. Use sample information only. No messages, uploads or decisions leave this browser. Reload to reset a scenario. Registration screens are for inspection only.</p>
<nav>${journeys.map(([label,mode,path])=>'<a href="Tibu-F5.html?case='+mode+'#'+path+'">'+label+'</a>').join('')}</nav><h2>Walkthroughs</h2><nav><a href="Seller.webm">Availability and inventory</a><a href="Admin.webm">Review a rejected shop</a></nav></html>`);
const req = createRequire(createRequire(resolve(tools, 'package.json')).resolve('lighthouse'));
const { launch } = await import(pathToFileURL(req.resolve('puppeteer-core')));
const browser = await launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,160)));
  const url=pathToFileURL(file).href;
  const report=message=>process.stdout.write(message+'\n');
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function go(mode,path,selector){
    await page.goto('about:blank');
    await page.goto(url+'?case='+mode+'#'+path);
    try { await page.waitForSelector(selector,{visible:true}); }
    catch(e){ report(JSON.stringify([path,errors,await page.evaluate(()=>document.body.innerText.slice(0,270))]));throw e; }
    await page.evaluate(()=>document.fonts.ready);
  }
  async function shot(label){
    await wait(350);
    await page.screenshot({path:join(directory,label+'.jpg'),type:'jpeg',quality:85,fullPage:true});
    report('Captured '+label);
  }
  const viewport=width=>page.setViewport({width,height:844,isMobile:true,hasTouch:true});
  await viewport(390);
  await go('guest','/sell','.seller-pitch a');
  await shot('Registration');
  await go('register','/sell','.seller-pitch button');
  await page.tap('.seller-pitch button');
  await page.waitForSelector('#seller-step-title');
  assert.equal(await page.$eval('#seller-step-title',n=>n.textContent),'Basics');
  for(let step=1;step<=7;step++){
    await go('draft','/seller/onboarding?step='+step,'#seller-step-title');
    assert.equal(await page.$eval('[aria-current="step"]',n=>n.textContent),await page.$eval('#seller-step-title',n=>n.textContent));
    assert((await page.$eval('.seller-progress',n=>n.textContent)).includes('Step '+step+' of 7'));
    await shot('Step-'+step);
  }
  for(const mode of ['seller','pending','rejected','unpublished']){
    await go(mode,'/seller','#seller-status');
    assert.equal(Boolean(await page.$('#seller-available-today')),mode==='seller');
    await shot('Dashboard-'+mode);
  }
  await go('seller','/seller/business','#edit-basics');
  await shot('Business');
  await go('toggle','/seller','#seller-available-today');
  await page.tap('#seller-available-today');
  await page.waitForFunction(()=>document.body.innerText.includes('Could not save'));
  assert.equal(await page.$eval('#seller-available-today',n=>n.getAttribute('aria-checked')),'false');
  await page.tap('#seller-available-today');
  await page.waitForSelector('#seller-available-today[aria-checked="true"]:enabled');
  report('PASS dashboard states, availability rollback and retry');
  const textIs=async text=>{
    try {await page.waitForFunction(t=>document.body.innerText.includes(t),{},text);}
    catch(e){report('Missing '+text+' '+JSON.stringify(await page.evaluate(()=>document.body.innerText.slice(-420))));throw e;}
  };
  const clickText=async text=>{
    const found=await page.evaluate(t=>[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===t)?.outerHTML,text);
    assert(found,'Missing '+text);
    await page.evaluate(t=>[...document.querySelectorAll('button')].find(b=>b.innerText.trim()===t).click(),text);
  };
  await go('seller','/seller/products','input[aria-label="Search your products"]');
  await shot('Inventory');
  await page.type('input[aria-label="Search your products"]','missing item');
  await textIs('No matching products');
  await clickText('Clear filters');
  await textIs('Crochet gift set');
  await go('empty','/seller/products','main');
  await textIs('Add your first product');
  await shot('Empty');
  await go('upload','/seller/products/item0','input[name=name]');
  await shot('Product');
  const consent=async()=>{
    const check=await page.$('form input[type=checkbox][required]:not(:checked)');
    if(check)await check.click();
  };
  await consent();
  await page.waitForSelector('form button[type=submit]:enabled');
  await clickText('Save changes');
  await textIs('Saved.');
  const input=await page.waitForSelector('input[type=file]:enabled');
  await input.uploadFile(resolve('src/assets/onboarding/handmade.webp'),resolve('src/assets/onboarding/desserts.webp'));
  await textIs('Photo failed to upload');
  await textIs('2 of 5 uploaded');
  await shot('Upload-recovery');
  await clickText('Retry');
  await textIs('3 of 5 uploaded');
  assert.equal(await page.$$eval('button[aria-label^="Remove photo "]',nodes=>nodes.length),3);
  report('PASS inventory filters, empty state, one failed file, later success and individual retry');
  await go('admin','/admin','input[type=search]');
  await textIs('Rosewood Studio');
  await shot('Admin');
  await page.type('input[type=search]','absent');
  await clickText('Clear search');
  await textIs('Rosewood Studio');
  const application='/admin/applications/shop';
  const confirm='dialog[open] button[type=submit]';
  for(const [id,action,result] of [[2,'Approve','Approved'],[0,'Reject','Rejected'],[1,'Unpublish','Unpublished'],[3,'Republish','Republished']]){
    await go('admin',application+id,'.admin-decision button');
    if(!id) await shot('Application');
    await page.evaluate(t=>[...document.querySelectorAll('.admin-decision button')].find(b=>b.innerText.trim()===t).focus(),action);
    await page.keyboard.press('Enter');
    await page.waitForSelector(confirm);
    await page.keyboard.press('Escape');
    await page.waitForSelector(confirm,{hidden:true});
    assert.equal(await page.evaluate(()=>document.activeElement.innerText.trim()),action);
    await page.keyboard.press('Enter');
    await page.waitForSelector(confirm);
    if(id<2){
      await page.click(confirm);
      await page.waitForSelector('dialog[open] textarea:focus');
      await page.type('dialog textarea','Please check the shop address.');
      if(!id) await shot('Reason');
    }
    await page.click(confirm);
    await textIs(result+' by Sample reviewer');
    report('PASS '+result+' for shop '+id);
  }
  await go('seller','/seller/enquiries','main');
  await textIs('Sample customer');
  await shot('Inbox');
  const composer='textarea[aria-label="Message text"]';
  await go('reply','/seller/enquiries/review',composer);
  const reply='Yes, we have pink.';
  await page.type(composer,reply);
  await page.tap('button[aria-label="Send message"]');
  await textIs('Retry');
  assert.equal(await page.$eval(composer,n=>n.value),reply);
  await shot('Reply-retry');
  await clickText('Retry');
  await page.waitForFunction(s=>document.querySelector(s).value==='',{},composer);
  await textIs(reply);
  await go('seller','/notifications','main');
  await textIs('New enquiry');
  await shot('Updates');
  report('PASS failed reply retained, sent on retry, notification list');
  await go('product','/seller/products/item0','input[name=name]');
  await page.type('input[name=name]',' pink');
  await clickText('Done');
  await textIs('Discard your changes?');
  await clickText('Keep editing');
  await consent();
  await clickText('Save changes');
  await textIs('Your entries are still here');
  assert((await page.$eval('input[name=name]',n=>n.value)).includes('pink'));
  await clickText('Save changes');
  await textIs('Saved.');
  await go('incomplete','/seller/onboarding?step=7','form button[type=submit]');
  await consent();
  await page.click('form button[type=submit]:enabled');
  await textIs('Save your phone and WhatsApp numbers.');
  await textIs('Add your shop logo.');
  assert(await page.$('form button[type=submit]:disabled'));
  await clickText('Go to step 3');
  await textIs('Step 3 of 7');
  assert.equal(await page.$eval('input[name=phone]',field=>field.value.replace(/\D/g,'').slice(-10)),'9000000000');
  report('PASS incomplete submission recovery and saved contact step');
  await go('submit','/seller/onboarding?step=7','form button[type=submit]');
  await consent();
  await page.click('form button[type=submit]:enabled');
  await page.waitForSelector('form button[type=submit]:enabled');
  await page.click('form button[type=submit]:enabled');
  await textIs('Under review');
  report('PASS interrupted product edit and application submission recovery');
  const widths=[320,360,375,390,393,412,430,767,768,1023,1024,1280,1440,1536,1920];
  const views=[
    ['Pitch','guest','/sell','.seller-pitch'],
    ...Array.from({length:7},(_,i)=>['Setup'+(i+1),'draft','/seller/onboarding?step='+(i+1),'#seller-step-title']),
    ['Dashboard','seller','/seller','#seller-status'],
    ['Business','seller','/seller/business','#edit-basics'],
    ['Inventory','seller','/seller/products','input[type=search]'],
    ['Editor','seller','/seller/products/item0','input[name=name]'],
    ['Messages','seller','/seller/enquiries','main a'],
    ['Alerts','admin','/notifications','button[data-unread]'],
    ['Seller-alerts','rejected','/notifications','button[data-unread]'],
    ['Nearby-alerts','buyer','/notifications','button[data-unread]'],
    ['Queue','admin','/admin','input[type=search]'],
    ['Decision','admin',application+0,'.admin-decision button'],
  ];
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  const device=await page.createCDPSession();
  const failures=[];
  for(const [label,mode,path,selector] of views){
    await go(mode,path,selector);
    await wait(320);
    for(const width of widths){
      await viewport(width);
      await device.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:32,bottom:34}});
      await page.evaluate(large=>{document.documentElement.style.fontSize=large?'200%':'';},width===320);
      await wait(80);
      const result=await page.evaluate(()=>{
        const root=document.documentElement;
        const overflow=root.scrollWidth-root.clientWidth;
        const trouble=[...document.querySelectorAll('main *')].filter(n=>n.getBoundingClientRect().right>root.clientWidth+1)
          .slice(0,4).map(n=>n.tagName+'.'+String(n.className).slice(0,24));
        return [overflow,trouble];
      });
      if(result[0]>1){report('Overflow '+label+' '+width+' '+JSON.stringify(result));failures.push([label,width]);}
      if(width===320||width===1440)await shot(label+'-'+width);
      if(width===390&&label==='Dashboard'){
        assert((await page.$eval('.seller-work',n=>parseFloat(getComputedStyle(n).paddingBottom)))>=82);
        assert.equal(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),true);
      }
    }
    report('Measured '+label+' '+widths.join(','));
  }
  await device.send('Emulation.setSafeAreaInsetsOverride',{insets:{}});
  await device.detach();
  await page.emulateMediaFeatures([]);
  if(!failures.length) report('PASS 15 widths, 200% text at 320, reduced motion and simulated safe insets');
  await viewport(390);
  await go('loading','/seller','[aria-label=Loading]');
  await shot('Loading');
  await go('error','/seller','main [role=alert]');
  await shot('Error');
  await clickText('Try again');
  await page.waitForSelector('#seller-status');
  await go('save','/seller/onboarding?step=1','input[name=name]');
  await page.type('input[name=name]',' West');
  await clickText('Next');
  await textIs('Your entries are still here');
  await clickText('Next');
  await textIs('Step 2 of 7');
  await page.click('[data-step-back]');
  await page.waitForSelector('input[name=name]');
  assert((await page.$eval('input[name=name]',n=>n.value)).includes('West'));
  report('PASS loading, error retry, draft restoration');
  await go('seller','/seller/products/new','input[name=name]');
  await page.type('input[name=name]','Small basket');
  await page.type('input[name=price]','450');
  await consent();
  await clickText('Save product');
  await textIs('Saved.');
  await page.waitForSelector('input[type=file]:enabled');
  report('PASS product creation unlocks photos');
  await go('admin','/admin','[role=tab]');
  await page.focus('[role=tab][aria-selected=true]');
  await page.keyboard.press('ArrowRight');
  await textIs('Cocoa Table');
  const rect=await (await page.$('[role=tablist]')).boundingBox();
  const y=Math.round(rect.y+rect.height/2);
  await page.touchscreen.touchStart(305,y);
  for(const x of [250,190,140,70]) await page.touchscreen.touchMove(x,y);
  await page.touchscreen.touchEnd();
  await page.waitForFunction(()=>document.querySelector('[role=tablist]').scrollLeft>0);
  report('PASS keyboard and touch scrolling');
  async function record(label, journey){
  const frames=[];
  const cdp=await page.createCDPSession();
  cdp.on('Page.screencastFrame',e=>{
    frames.push([e.metadata.timestamp,e.data]);
    void cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId});
  });
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:85});

  await wait(750);
  await journey();
  await wait(950);
  await cdp.send('Page.stopScreencast');
  await cdp.detach();
  assert(frames.length>2);
  if(frames.length){
  const movie=join(directory,label+'.webm');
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

  }
  await viewport(390);
  await go('seller','/seller','#seller-available-today');
  await record('Seller',async()=>{
    await page.tap('#seller-available-today');
    await page.waitForSelector('#seller-available-today[aria-checked="true"]:enabled');
    await wait(900);
    await page.tap('a[href="#/seller/products"]');
    await page.waitForSelector('input[type=search]');
    await wait(950);
    await page.type('input[type=search]','baskets',{delay:180});
    await wait(650);
    await clickText('Clear filters');
  });
  await go('admin',application+2,'.admin-decision button');
  await record('Admin',async()=>{
    await page.tap('.admin-decision button');
    await page.waitForSelector(confirm);
    await wait(1300);
    await page.tap(confirm);
    await textIs('Approved by Sample reviewer');
  });
  const alertButton='main button[data-unread]';
  await go('admin','/notifications',alertButton);
  await shot('Admin-alerts');
  await page.evaluate(()=>{
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});
    document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));
  });
  const reads=await page.evaluate(()=>window.reviewInboxReads);
  await wait(61000);
  assert.equal(await page.evaluate(()=>window.reviewInboxReads),reads);
  await page.evaluate(()=>{
    delete document.visibilityState;
    document.dispatchEvent(new Event('visibilitychange',{bubbles:true}));
  });
  await page.waitForFunction(n=>window.reviewInboxReads>n,{},reads);
  const resumed=await page.evaluate(()=>window.reviewInboxReads);
  await page.waitForFunction(n=>window.reviewInboxReads>n,{timeout:67000},resumed);
  report('PASS hidden inbox paused, immediate foreground refresh, visible 60s polling');
  await page.focus(alertButton);
  await page.keyboard.press('Enter');
  await page.waitForSelector('.admin-decision button');
  await textIs('Rosewood Studio');
  await page.goBack();
  await page.waitForFunction(()=>document.querySelectorAll('main button[data-unread]').length===1);
  await clickText('Mark all as read');
  await page.waitForSelector(alertButton,{hidden:true});
  await page.waitForFunction(()=>[...document.querySelectorAll('a')].some(a=>a.textContent==='Review pending applications'));
  await page.click('main a[href="#/admin"]');
  await textIs('0 unread application alerts');
  await textIs('1 pending review');
  await go('admin&again=1','/notifications',alertButton);
  await textIs('Seller application resubmitted');
  await page.tap(alertButton);
  await page.waitForSelector('.admin-decision button');
  await textIs('Lila Textiles');
  await clickText('Approve');
  await page.waitForSelector(confirm);
  await page.click(confirm);
  await textIs('Approved by Sample reviewer');
  await go('rejected','/notifications',alertButton);
  await page.tap(alertButton);
  await textIs('Fix and resubmit');
  await clickText('Fix and resubmit');
  await textIs('Step 1 of 7');
  await go('approved','/notifications',alertButton);
  await page.tap(alertButton);
  await page.waitForSelector('#seller-available-today');
  await go('unpublished','/notifications',alertButton);
  await page.tap(alertButton);
  await textIs('Your shop is unpublished');
  await go('buyer','/notifications',alertButton);
  await page.tap(alertButton);
  await textIs('Aura Candles');
  await shot('Nearby');
  await go('noalerts','/notifications','main');
  await textIs('No notifications yet');
  await go('readerror','/notifications',alertButton);
  await clickText('Mark all as read');
  await textIs('Couldn’t mark as read');
  await page.waitForSelector(alertButton);
  await clickText('Try again');
  await page.waitForSelector(alertButton,{hidden:true});
  report('PASS F5I admin read isolation, resubmitted approval, seller decisions, buyer scope and read retry');
  await viewport(390);
  await go('buyer','/profile','fieldset legend');
  for (const mode of ['dark','light','system']) {
    await page.evaluate(value=>document.querySelector('input[name="appearance"][value="'+value+'"]').click(),mode);
    await page.waitForFunction(value=>document.documentElement.dataset.theme===value,{},mode);
    await page.reload();
    await page.waitForSelector('input[name="appearance"]:checked');
    assert.equal(await page.$eval('input[name="appearance"]:checked',input=>input.value),mode);
    assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),mode==='system'?'light dark':mode);
  }
  for (const route of ['/privacy','/terms','/grievance-redressal','/about','/help','/seller/reviews']) {
    await viewport(320);
    await go('approved',route,'main');
    await page.evaluate(()=>{ document.documentElement.style.fontSize='200%';document.documentElement.dataset.theme='dark'; });
    await wait(150);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route);
  }
  report('PASS F6 appearance reload, narrow reading and review screens');
  assert.deepEqual(failures,[]);
  assert.deepEqual(errors,[]);
  report('PASS registration, role transition and all seven steps');
} finally { await browser.close(); }
