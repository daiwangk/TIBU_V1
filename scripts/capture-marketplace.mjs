import { cp, writeFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';

const [, , tools, folder, reference]=process.argv;
const audit=createRequire(createRequire(resolve(tools,'package.json')).resolve('lighthouse'));
const {launch}=await import(pathToFileURL(audit.resolve('chrome-launcher')));
const {connect}=await import(pathToFileURL(audit.resolve('puppeteer-core')));

const motion = process.argv[5] === 'f3e';
const suffix = motion ? '.png' : '.jpg';
const pairs=[];
for(const [screen,slug] of Object.entries({Home:'home',Search:'search',Category:'category',Product:'detail',Storefront:'shop'})){
  for(const width of [390,1440]){
    const key=screen+'-'+width;
    const actual='F3-'+slug+'-'+width+'.png';
    await stat(join(folder,actual));
    await cp(motion ? join(reference,actual) : join(reference,'Tibu 2.0',key+'.jpg'),join(folder,key+suffix));
    pairs.push({key,actual});
  }
}
await writeFile(join(folder,'Compare.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TIBU · Reference and Application</title><style>body{margin:0 auto;padding:20px;background:#fbf6ef;color:#5a2348;font:600 16px system-ui;text-align:center}
select{padding:12px;border:1px solid #5a2348;background:white;color:inherit;border-radius:12px;font:inherit}
main{display:flex;gap:18px;justify-content:center;margin-top:16px}section{min-width:0}img{display:block;margin:12px auto;width:100%;max-height:79vh;object-fit:contain;object-position:top;border-radius:12px}</style>
<label>TIBU · <select aria-label="Matched captures">${pairs.map(n=>'<option>'+n.key+'</option>').join('')}</select></label>
<main><section>${motion ? "F3E before" : "F3.2"}<img alt="Approved version"></section><section>${motion ? "F3E corrected" : "Application"}<img alt="Polished version"></section></main>
<script>const s=document.querySelector('select');const pairs=${JSON.stringify(pairs)};s.onchange=()=>document.querySelectorAll('img').forEach((img,i)=>img.src=i?pairs[s.selectedIndex].actual:s.value+'${suffix}');s.onchange()</script></html>`);
const chrome=await launch({chromeFlags:['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']});
try {
  const browser=await connect({browserURL:'http://127.0.0.1:'+chrome.port});
  const page=await browser.newPage();
  page.setDefaultTimeout(6000);
  await page.setViewport({width:390,height:844});
  await page.goto(pathToFileURL(join(folder,'Compare.html')).href);
  await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));

  await page.goto(pathToFileURL(join(folder,'Tibu-F3.html')).href+'#/');
  await page.waitForSelector('.home-row .product-link');
  const cdp=await page.createCDPSession();
  const frames=[];
  cdp.on('Page.screencastFrame',e=>{
    frames.push([e.metadata.timestamp,e.data]);
    void cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId});
  });
  const tap=async selector=>{await page.click(selector);await pause(690);};
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:390,maxHeight:844});

  await pause(750);
  await tap('.bottom-nav a:nth-child(2)');
  await page.type('.search-toolbar input','candle',{delay:140});
  await page.waitForSelector('.product-link');
  await tap('button[aria-label^="Open filters"]');
  await page.keyboard.press('Escape');
  await pause(550);
  await page.waitForSelector('.product-link');
  await tap('.product-link');
  await page.waitForSelector('footer.detail-contact');
  if (motion) {
    await tap('[aria-label="Enlarge photo"]');
    await tap('[aria-label="Zoom in"]');
    await tap('[aria-label="Reset photo"]');
    await page.keyboard.press('Escape');
    await pause(350);
  }
  await tap('.save-button');
  await page.keyboard.press('Escape');
  await pause(550);
  await tap('button[aria-label="Go back"]');
  await tap('.bottom-nav a:first-child');
  await tap('.home-row .product-link');
  await pause(550);
  if (motion) {
    await page.goto('about:blank');
    await page.goto(pathToFileURL(join(folder,'Tibu-Saves.html')).href+'#/search?tab=products&sort=newest');
    const heart='.marketplace-search .save-button';
    await page.waitForSelector(heart);
    await page.waitForNetworkIdle();
    await tap(heart);
    await page.waitForSelector(heart+'[aria-pressed=true]');
    await tap(heart);
    const undo='[data-sonner-toast] [data-button]';
    await page.waitForSelector(undo);
    await tap(undo);
    await page.waitForSelector(heart+'[aria-pressed=true]');
    process.stdout.write('PASS local save, unsave and Undo\n');
  }
  await cdp.send('Page.stopScreencast');
  assert(frames.length>12);
  const movie=join(folder,'Tibu-F3.webm');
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

  process.stdout.write('Comparison pairs '+pairs.length+', recorded frames '+frames.length+'\n');
  browser.disconnect();
}finally{await chrome.kill();}
