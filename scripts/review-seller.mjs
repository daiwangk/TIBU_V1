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
const sprite = (await readFile('public/home-market.svg', 'utf8')).replace('<svg ', '<svg width="0" height="0" aria-hidden="true" ');
await writeFile(file, `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' data:; img-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'">
<title>Tibu · ${name}</title>${geometry}<style>${css}</style></head><body>${sprite}<div id="root"></div>
<script>document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(a&&!a.getAttribute('href').startsWith('#'))e.preventDefault()},true)</script>
<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body></html>`);

const journeys = [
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
<nav>${journeys.map(([label,mode,path])=>'<a href="Tibu-F5.html?case='+mode+'#'+path+'">'+label+'</a>').join('')}</nav></html>`);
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
    if (['Registration','Step-1','Dashboard-seller','Inventory','Admin','Application','Product'].includes(label)) {
      const preview=await page.screenshot({type:'jpeg',quality:55,encoding:'base64'});
      report('F5shot '+label+' '+preview);
    }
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
  await consent();
  await clickText('Save changes');
  await textIs('Your entries are still here');
  assert((await page.$eval('input[name=name]',n=>n.value)).includes('pink'));
  await clickText('Save changes');
  await textIs('Saved.');
  await go('submit','/seller/onboarding?step=7','form button[type=submit]');
  await consent();
  await page.click('form button[type=submit]:enabled');
  await page.waitForSelector('form button[type=submit]:enabled');
  await page.click('form button[type=submit]:enabled');
  await textIs('Under review');
  report('PASS interrupted product edit and application submission recovery');
  assert.deepEqual(errors,[]);
  report('PASS registration, role transition and all seven steps');
} finally { await browser.close(); }
