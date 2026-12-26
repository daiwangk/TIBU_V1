import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { routes, buildFixture, photoFixtures, staticServer, listen, launch, connect, navigate } from './measure-lighthouse.mjs';

const [, , , base, head, original, destination, scenario] = process.argv;
const folder = resolve(destination, scenario);
await mkdir(folder, { recursive: true });
const servers = new Map();
const heavy = ['photos', 'gallery'].includes(scenario);
const method = ['photos', 'standard'].includes(scenario) ? 'simulate' : 'devtools';
const targets = { home: 'Home', collection: 'Category', gallery: 'Product', product: 'Product' };
const entries = [['main', base], ['original', original], ['optimized', head]];
const samples = [];
const save = (name, value) => writeFile(resolve(folder, name), JSON.stringify(value));
async function capture(prefix, artifacts, lhr) {
  const trace = artifacts.Trace ?? artifacts.traces?.defaultPass;
  const log = artifacts.DevtoolsLog ?? artifacts.devtoolsLogs?.defaultPass;
  if (!trace?.traceEvents || !log) throw Error('Trace unavailable ' + Object.keys(artifacts));
  const events = trace.traceEvents;
  await writeFile(resolve(folder, prefix + '.trace.json.gz'), gzipSync(JSON.stringify(trace)));
  await save(prefix + '.network.json', log.filter(item => item.method.startsWith('Network.')));
  const shifts = events.filter(e => e.name === 'LayoutShift' && !e.args.data.had_recent_input).map(e => e.args.data);
  const decode = events.filter(e => /Decode Image|ImageDecodeTask/.test(e.name) && e.dur);
  const paints = events.filter(e => e.name === 'largestContentfulPaint::Candidate').map(e => e.args.data);
  const priorities = log.filter(e=>e.method==='Network.requestWillBeSent' && e.params.type==='Image')
    .map(e=>[new URL(e.params.request.url).pathname.slice(0,90),e.params.request.initialPriority,
      ...log.filter(m=>m.method==='Network.resourceChangedPriority'&&m.params.requestId===e.params.requestId).map(m=>m.params.newPriority)]);
  const info = { prefix, priorities, shifts, paints, decodeTasks: decode.length, decodeMs: decode.reduce((s,e)=>s+e.dur,0)/1000,
    phases:lhr.audits['lcp-breakdown-insight']?.details?.items };
  await save(prefix + '.paint.json', info);
  process.stdout.write('Paint '+JSON.stringify(info)+'\n');
}

let chrome;
try {
  for (const [label,root] of entries) {
    const output = resolve(destination, '..', scenario + '-' + label);
    await buildFixture(root, output, heavy ? photoFixtures(true) : undefined);
    const server = staticServer(output);
    await listen(server);
    servers.set(label,server);
  }
  chrome = await launch({ chromeFlags: ['--headless=new','--disable-background-networking','--disable-dev-shm-usage',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1','--no-sandbox'] });
  for (const [route,path] of routes) {
    if (targets[scenario] && targets[scenario] !== route) continue;
    for (let run=0;run<5;run++) {
      const order = [...servers.keys()];
      if (run%2) order.reverse();
      for (const label of order) {
        const prefix = route+'-'+label;
        const sample=await navigate(servers.get(label),chrome,path,method,run ? null :
          (artifacts,lhr)=>capture(prefix,artifacts,lhr));
        const transfer={js:0,css:0,html:0,images:0,other:0};
        for (const {file,bytes} of sample.requests) {
          const kind=file.endsWith('.js')?'js':file.endsWith('.css')?'css':/\.(webp|png|jpe?g|avif|svg)$/i.test(file)?'images':file===path.split('?')[0]?'html':'other';
          transfer[kind]+=bytes;
        }
        samples.push({route,label,run,transfer,...sample});
        const {data,observedLcp,lcpNode,fcp,requests}=sample;
        process.stdout.write('Sample '+JSON.stringify({route,label,run,data,observedLcp,lcpNode,fcp,transfer,phases:sample.lcpPhases?.[0]?.items?.map(x=>Math.round(x.duration))})+'\n');
        if (!run) process.stdout.write('Waterfall '+prefix+' '+JSON.stringify(requests)+'\n');
      }
    }
  }
  await save('samples.json',samples);
  if (scenario === 'home') await verifyStartup(chrome, servers.get('optimized'));
} finally {
  await chrome?.kill();
  for (const server of servers.values()) server.close();
}

// Separate from timed samples. Hold scripts to check the usable HTML and
// exercise the handoff with focus already inside the page.
async function verifyStartup(chrome, server) {
  const browser = await connect({ browserURL:'http://127.0.0.1:'+chrome.port });
  try {
    for (const width of [390, 1280]) {
      const context = await browser.createBrowserContext();
      const page = await context.newPage();
      await page.setViewport({ width, height:844 });
      const photos = [];
      let resume;
      const gate = new Promise(resolve => { resume = resolve; });
      await page.setRequestInterception(true);
      page.on('request', async request => {
        if (request.resourceType() === 'script') await gate;
        if (/market-\d+.*webp/.test(request.url())) photos.push(request.url());
        await request.continue();
      });
      const visit = page.goto('http://127.0.0.1:'+server.address().port);
      await page.waitForSelector('#first-browse',{ visible:true });
      await page.evaluate(()=>document.querySelector('.hero-market img').decode());
      const snapshot = () => page.evaluate(() => {
        const hero = document.querySelector('.home-hero');
        const link = hero.querySelector('a');
        return [hero.innerText, link.href, hero.querySelector('img').currentSrc];
      });
      const first = await snapshot();
      await page.focus('#first-browse');
      await page.screenshot({path:resolve(folder,'native-'+width+'.png')});
      resume();
      await visit;
      await page.waitForSelector('.home-row .product-link');
      assert.deepEqual(await snapshot(), first);
      assert.equal(photos.length,1);
      assert(await page.evaluate(()=>document.activeElement.matches('.hero-action')));
      process.stdout.write('PASS native browse, same hero and one download at '+width+'px\n');
      await context.close();
    }
  } finally {
    browser.disconnect();
  }
}
