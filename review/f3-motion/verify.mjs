import {readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const [tools,folder]=process.argv.slice(2);
const requireTool=createRequire(createRequire(resolve(tools,'package.json')).resolve('lighthouse'));
const {launch}=await import(pathToFileURL(requireTool.resolve('chrome-launcher')));
const {connect}=await import(pathToFileURL(requireTool.resolve('puppeteer-core')));
const html=await readFile(join(folder,'Tibu-Motion-Lab.html'),'utf8');
const file=join(folder,'Tibu-F3.3.html');
await writeFile(file,html.replace(/<title>.*?<\/title>/,'<title>TIBU F3.3</title>'));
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
  const photo=async name=>{
    await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
    const img=await page.screenshot({path:join(folder,name+'.jpg'),type:'jpeg',quality:84});
    if(['Study10-390','Study26-390','Study1-1440'].includes(name)){
      const b=img.toString('base64');
      for(let i=0;i<b.length;i+=6000)process.stdout.write('Frame '+name+' '+b.slice(i,i+6000)+'\n');
    }
  };
  for(const width of [360,390,430,767,768,1023,1024,1280,1440]){
    await page.setViewport({width,height:844,hasTouch:width<1024});
    await page.goto(url);
    await page.waitForSelector('.s-studio select');
    for(const [i,id] of [1,6,9,10,11,26,27,28,29,30,31,32,33,34,35,36,37,38].entries()){
      await choose(i);
      assert.equal(await page.$$eval('.s-panes > section',els=>els.length),i<6?2:1,'comparison panes '+id);
      const overflow=await page.$eval('.s-studio',el=>el.scrollWidth-el.clientWidth);
      assert(overflow<2,'horizontal overflow '+width+' study '+id+' by '+overflow);
      if([390,1440].includes(width)&&i<6)await photo('Study'+id+'-'+width);
    }
    process.stdout.write('18 studies fit '+width+'px\n');
  }
  await page.setViewport({width:390,height:844,hasTouch:true});
  await page.goto(url);
  await page.waitForSelector('.s-studio select');
  const tap=async sel=>{await page.waitForSelector(sel,{visible:true});await page.tap(sel);};
  await choose(0);
  await tap('.s-toggle');
  assert.equal(await page.$eval('.s-toggle',e=>e.ariaChecked),'true');
  await choose(1);
  await tap('.s-stack input');
  await tap('.s-stack .s-action');
  await page.waitForFunction(()=>document.querySelector('.s-stack [role=status]').textContent.includes('failed'));
  await tap('.s-stack .s-action');
  await page.waitForSelector('.s-done');
  await choose(3);
  await tap('.s-heart');
  await page.waitForSelector('.s-heart[aria-pressed=true]');
  await tap('.s-heart');
  await page.waitForSelector('.s-heart[aria-pressed=false]');
  await choose(7);
  await tap('.s-heart');
  await page.waitForSelector('.s-heart[aria-pressed=true]');
  await choose(9);
  await tap('.s-cats button:nth-child(2)');
  await page.waitForSelector('.s-cats button:nth-child(2)[aria-pressed=true]');
  await choose(12);
  await page.$eval('.s-canvas',el=>el.scrollIntoView({block:'center'}));
  const box=await page.$eval('.s-canvas',el=>{const b=el.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2];});
  const cdp=await page.createCDPSession();
  const pinch=(type,d)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:d?[-1,1].map((s,i)=>({id:i+1,x:box[0]+s*d,y:box[1]})):[]});
  await pinch('touchStart',28);
  for(const d of [40,50,65])await pinch('touchMove',d);
  await pinch('touchEnd');
  await page.waitForFunction(()=>parseInt(document.querySelector('.s-viewer output').textContent)>150);
  await tap('[aria-label="Reset photo"]');
  await page.focus('.s-canvas');
  await page.keyboard.press('=');
  await page.waitForFunction(()=>document.querySelector('output').textContent==='150%');
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.waitForSelector('.s-studio[data-quiet=true]');
  await choose(3);await tap('.s-heart');
  assert.equal(await page.$eval('.s-liquid',e=>e.getAnimations({subtree:true}).length),0);
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'no-preference'}]);
  await tap('.s-studio header .s-action');
  await page.select('[aria-label="Choose screen"]','1');
  await tap('.u-grid .u-heart');
  await tap('.u-toast button');
  await tap('.u-grid .u-card');
  await page.waitForSelector('[data-hero]');
  await page.evaluate(()=>history.back());
  await page.waitForSelector('.u-grid .u-card');
  assert.deepEqual(errors,[]);
  process.stdout.write('PASS mobile touch, progress retry, liquid reversal, pinch, keyboard zoom, reduced motion, Undo and browser Back\n');
  browser.disconnect();
} finally {await chrome.kill();}
