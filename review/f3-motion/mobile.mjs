import geometry from './geometry.mjs';
import {readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const [tools,folder]=process.argv.slice(2);
const requireTool=createRequire(createRequire(resolve(tools,'package.json')).resolve('lighthouse'));
const {launch}=await import(pathToFileURL(requireTool.resolve('chrome-launcher')));
const {connect}=await import(pathToFileURL(requireTool.resolve('puppeteer-core')));
import {setTimeout as pause} from 'node:timers/promises';
const original=process.argv[4];
const prior=join(original,'F3.3.html');
const source=await readFile(join(original,'Tibu-Motion-Lab.html'),'utf8');
await writeFile(prior,source.replace(/<title>.*?<\/title>/,'<title>TIBU F3.3</title>'));
const file=join(folder,'Tibu-F3.4.html');
const chrome=await launch({chromeFlags:['--headless=new','--no-sandbox','--disable-background-networking']});
try{
  const browser=await connect({browserURL:'http://127.0.0.1:'+chrome.port});
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);process.stdout.write('Page error '+e.message+'\n');});
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Network request');});
  page.setDefaultTimeout(5000);
  const url=pathToFileURL(file).href;
  page.on('console',m=>{if(m.type()==='error')process.stdout.write('Console '+m.text().slice(0,200)+'\n');});
  const choose=async i=>{await page.select('.s-studio select',String(i));await page.evaluate(()=>document.querySelector('.s-studio').scrollTop=0);};

  const cdp=await page.createCDPSession();
  const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y,id:1}]:[]});
  const center=selector=>page.$eval(selector,el=>{
    el.scrollIntoView({block:'center'});
    const b=el.getBoundingClientRect();
    return [b.left+b.width/2,b.top+b.height/2];
  });
  const frames=[];
  cdp.on('Page.screencastFrame',e=>{
    frames.push([e.metadata.timestamp,e.data]);
    void cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId});
  });
  for(const [version,path] of [['3.3',prior],['3.4',file]]){
    await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
    await page.goto(pathToFileURL(path).href);
    await page.waitForSelector('.s-studio select');
    frames.length=0;
    await cdp.send('Page.startScreencast',{format:'jpeg',quality:85,maxWidth:390,maxHeight:844});
    for(const [i,selector] of [[2,'.s-press'],[6,'.s-shared'],[8,'.s-viewer button'],[14,'.s-scroller']]){
      await choose(i);
      const [x,y]=await center(selector);
      await pause(400);
      const shot=await page.screenshot({type:'jpeg',quality:80,path:join(folder,'Study-'+version+'-'+i+'.jpg')});
      const jpg=shot.toString('base64');
      for(let k=0;k<jpg.length;k+=6000)process.stdout.write('Frame m'+version+'-'+i+' '+jpg.slice(k,k+6000)+'\n');
      const report=await page.$eval(selector,el=>{
        const r=n=>{const b=n.getBoundingClientRect();return [b.x,b.width,b.height].map(Math.round);};
        return [r(el.closest('section')),r(el),r(el.querySelector('img'))];
      });
      process.stdout.write('Bounds '+version+' '+selector+' '+JSON.stringify(report)+'\n');
      for(const dir of [-1,1]){
        if(i===14){
          await page.$eval(selector,(el,d)=>el.scrollBy({top:d*-185,behavior:'smooth'}),dir);
        }else{
          await touch('touchStart',x,y);
          await pause(165);
          await touch('touchEnd');
        }
        await pause(650);
      }
    }
    await cdp.send('Page.stopScreencast');
    const movie=join(folder,'Mobile-'+version+'.webm');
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
    assert(frames.length>15);
    process.stdout.write('Recorded '+version+' frames '+frames.length+'\n');
  }
  await geometry(page,url,center,touch);
  assert.deepEqual(errors,[]);
  browser.disconnect();
}finally{await chrome.kill();}
