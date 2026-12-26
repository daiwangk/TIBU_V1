import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { routes, buildFixture, photoFixtures, staticServer, listen, launch, navigate } from './measure-lighthouse.mjs';

const [, , , base, head, original, destination, scenario] = process.argv;
const folder = resolve(destination, scenario);
await mkdir(folder, { recursive: true });
const servers = new Map();
const diagnostic = scenario === 'probe';
const heavy = ['photos', 'gallery'].includes(scenario);
const method = ['photos', 'standard'].includes(scenario) ? 'simulate' : 'devtools';
const targets = { home: 'Home', collection: 'Category', gallery: 'Product', probe: 'Home' };
const entries = diagnostic ? [['optimized', head]] : [['main', base], ['original', original], ['optimized', head]];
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
  const info = { prefix, shifts, paints, decodeTasks: decode.length, decodeMs: decode.reduce((s,e)=>s+e.dur,0)/1000,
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
  if (diagnostic) {
    const { connect } = await import('./measure-lighthouse.mjs');
    const browser = await connect({browserURL:'http://127.0.0.1:'+chrome.port});
    const page = await browser.newPage();
    page.on('pageerror', err=>process.stdout.write('Page error '+err.message+'\n'));
    page.on('request',req=>process.stdout.write('Requested '+req.url().slice(0,95)+'\n'));
    await page.goto('http://127.0.0.1:'+servers.get('optimized').address().port);
    await page.waitForSelector('.home-row .product-link',{timeout:7000});
    process.stdout.write('Codec '+JSON.stringify(await page.evaluate(async()=>{
      const img=document.querySelector('.hero-market img');
      const results=[];
      for(const url of [img.src, img.parentElement.querySelector('source').srcset]){
        const response=await fetch(url);
        const source=await response.blob();
        const bitmap=await createImageBitmap(source);
        const canvas=document.createElement('canvas');
        canvas.width=bitmap.width;
        canvas.height=bitmap.height;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        ctx.drawImage(bitmap,0,0);
        const pixels=()=>ctx.getImageData(0,0,canvas.width,canvas.height).data;
        const original=pixels();
        for(const type of ['image/webp','image/avif']){
          const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,.85));
          ctx.drawImage(await createImageBitmap(blob),0,0);
          const mse=pixels().reduce((sum,v,i)=>sum+(original[i]-v)**2,0)/(bitmap.width*bitmap.height*3);
          results.push([bitmap.width,source.size,type,blob.type,blob.size,10*Math.log10(255**2/mse)]);
          ctx.drawImage(bitmap,0,0);
        }
      }
      return results;
    }))+'\n');
    browser.disconnect();
  }
  for (const [route,path] of routes) {
    if (targets[scenario] && targets[scenario] !== route) continue;
    for (let run=0;run<(diagnostic?1:5);run++) {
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
        process.stdout.write('Sample '+JSON.stringify({route,label,run,data,observedLcp,lcpNode,fcp,transfer})+'\n');
        if (!run) process.stdout.write('Waterfall '+prefix+' '+JSON.stringify(requests)+'\n');
      }
    }
  }
  await save('samples.json',samples);
} finally {
  await chrome?.kill();
  for (const server of servers.values()) server.close();
}
