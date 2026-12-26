import { cp, readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';

const [, , tools, folder, previous]=process.argv;
const audit=createRequire(createRequire(resolve(tools,'package.json')).resolve('lighthouse'));
const {launch}=await import(pathToFileURL(audit.resolve('chrome-launcher')));
const {connect}=await import(pathToFileURL(audit.resolve('puppeteer-core')));
const complete=await readFile(join(folder,'Tibu-Motion-Lab.html'),'utf8');
await writeFile(join(folder,'Tibu-F3.3.html'),complete.replace(/<title>.*?<\/title>/,'<title>TIBU F3.3</title>'));
const before=join(folder,'F3.2');
await cp(join(previous,'Tibu 2.0'),before,{recursive:true});
const files=(await readdir(before)).filter(n=>n.endsWith('.jpg')).sort();
for(const file of files)await stat(join(folder,'Tibu 2.0',file));
await writeFile(join(folder,'Compare.html'),`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TIBU · F3.2 and F3.3</title><style>body{margin:0 auto;padding:20px;background:#fbf6ef;color:#5a2348;font:600 16px system-ui;text-align:center}
select{padding:12px;border:1px solid #5a2348;background:white;color:inherit;border-radius:12px;font:inherit}
main{display:flex;gap:18px;justify-content:center;margin-top:16px}section{min-width:0}img{display:block;margin:12px auto;width:100%;max-height:79vh;object-fit:contain;object-position:top;border-radius:12px}</style>
<label>TIBU · <select aria-label="Matched captures">${files.map(n=>'<option>'+n+'</option>').join('')}</select></label>
<main><section>F3.2<img alt="Approved version"></section><section>F3.3<img alt="Polished version"></section></main>
<script>const s=document.querySelector('select');s.value='Storefront-390.jpg';s.onchange=()=>document.querySelectorAll('img').forEach((img,i)=>img.src=(i?'Tibu 2.0/':'F3.2/')+s.value);s.onchange()</script></html>`);
const chrome=await launch({chromeFlags:['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking']});
try {
  const browser=await connect({browserURL:'http://127.0.0.1:'+chrome.port});
  const page=await browser.newPage();
  page.setDefaultTimeout(6000);
  await page.setViewport({width:390,height:844});
  await page.goto(pathToFileURL(join(folder,'Compare.html')).href);
  await page.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
  // Build compact review sheets from the actual delivered captures.
  for(const width of [390,1440]){
    for(const dark of [false,true]){
      const shots=await Promise.all(['Home','Search','Category','Product','Storefront','Saved','Profile','Seller'].map(name=>
        readFile(join(folder,'Tibu 2.0',name+'-'+width+(dark?'-dark':'')+'.jpg'),'base64')));
      const jpg=await page.evaluate(async (w,sources)=>{
        const grid=document.createElement('canvas');
        const x=w===390?180:420,y=w===390?390:280,cols=w===390?4:2;
        grid.width=x*cols;grid.height=y*8/cols;
        const ctx=grid.getContext('2d');
        for(const [i,source] of sources.entries()){
          const img=new Image();
          img.src='data:image/jpeg;base64,'+source;
          await img.decode();
          ctx.drawImage(img,(i%cols)*x,Math.floor(i/cols)*y,x,y);
        }
        return grid.toDataURL('image/jpeg',.74).split(',')[1];
      },width,shots);
      for(let i=0;i<jpg.length;i+=6000)process.stdout.write('Frame grid'+width+dark+' '+jpg.slice(i,i+6000)+'\n');
    }
  }
  await page.goto(pathToFileURL(join(folder,'Tibu-Motion-Lab.html')).href);
  const jump=i=>page.select('[aria-label="Choose screen"]',String(i));
  await jump(5);
  const saved=()=>page.$$eval('.u-grid article',els=>els.map(el=>el.dataset.card));
  const original=await saved();
  await page.$eval('.u-grid article',el=>{
    for(const [type,x] of [['touchstart',170],['touchend',50]]){
      const touch=new Touch({identifier:1,target:el,clientX:x,clientY:120});
      el.dispatchEvent(new TouchEvent(type,{bubbles:true,touches:type==='touchstart'?[touch]:[],changedTouches:[touch]}));
    }
  });
  assert.deepEqual(await saved(),original.slice(1));
  await page.click('.u-toast button');
  assert.deepEqual(await saved(),original);
  await jump(1);
  await page.click('.u-grid article:first-child .u-heart');
  await page.click('.u-grid article:nth-child(2) .u-heart');
  assert.equal((await page.$$('.u-toast')).length,2);
  await page.click('.u-toast button');
  await page.click('.u-toast button');
  await jump(0);
  await page.click('[aria-label="Compare"]');
  await page.click('.f31-compare summary');
  for(let i=1;i<=10;i++){
    await page.select('[aria-label="Client screen"]',String(i));
    await page.$eval('.u-pair img',el=>el.decode());
  }
  await page.keyboard.press('Escape');
  await page.click('[aria-label="Present"]');
  assert.equal(await page.$('.u-tools'),null);
  const cdp=await page.createCDPSession();
  const frames=[];
  cdp.on('Page.screencastFrame',e=>{
    frames.push([e.metadata.timestamp,e.data]);
    void cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId});
  });
  const tap=async selector=>{await page.click(selector);await pause(690);};
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:88,maxWidth:390,maxHeight:844});
  await pause(750);
  await page.keyboard.press('Escape');
  await jump('intro');
  await tap('.f3-mark');
  await jump(2);
  await tap('.u-categories button:nth-child(2)');
  await tap('.u-categories button:first-child');
  await jump(0);
  await tap('[aria-label="Present"]');
  await tap('.u-small .u-find');
  await page.keyboard.type('cake',{delay:165});
  await pause(450);
  await tap('.u-grid .u-heart');
  await tap('.u-toast button');
  await tap('.u-grid .u-card');
  await tap('[aria-label="Photo 2"]');
  await tap('[data-hero]');
  await tap('[aria-label="Zoom in"]');
  await tap('[aria-label="Reset photo"]');
  await page.keyboard.press('Escape');
  await tap('.u-by');
  await tap('.identity32 button');
  await tap('.f3-sticky button:nth-child(2)');
  await tap('.f3-clips button');
  await pause(1100);
  await tap('.f3-sticky button:first-child');
  await tap('.u-small [aria-label=Back]');
  await tap('.u-small [aria-label=Back]');
  await tap('.u-dock button:nth-child(3)');
  await tap('.u-grid .u-heart');
  await tap('.u-toast button');
  await tap('.u-dock button:first-child');
  await cdp.send('Page.stopScreencast');
  assert(frames.length>12);
  const movie=join(folder,'Tibu-F3.3.webm');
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
  await page.keyboard.press('Escape');
  await page.click('[aria-label="Preview options"]');
  await (await page.$('.u-settings input[type=file]')).uploadFile(movie);
  await page.keyboard.press('Escape');
  await page.select('[aria-label="Choose screen"]','4');
  await page.click('[aria-label="Present"]');
  await page.click('.f3-sticky button:nth-child(2)');
  assert.equal(await page.$('.f3-clips input'),null);
  await page.$eval('video',v=>v.play());
  await page.waitForFunction(()=>document.querySelector('video').currentTime>.2);
  process.stdout.write('Offline comparison pairs '+files.length+', ten references, local video playback, recorded frames '+frames.length+'\n');
  browser.disconnect();
}finally{await chrome.kill();}
