import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { strict as assert } from 'node:assert';
import { journey } from './journey.mjs';
import { screens } from '../catalog.js';
import { sample } from './current.mjs';

export async function inspect(browser, folder) {
  const file=resolve(folder,'Tibu-Motion-Lab.html');
  const page=await browser.newPage();
  const issues=new Set(), after={};
  page.setDefaultTimeout(4000);
  page.on('pageerror',e=>issues.add(e.message));
  page.on('console',m=>{if (m.type()==='error') issues.add(m.text().slice(0,140));});
  page.on('request',r=>{if(!/^(file|blob|data):/.test(r.url())) issues.add('External request');});
  const visit=()=>page.goto(pathToFileURL(file).href);
  await visit();
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await journey(page);
  await visit();
  const click=name=>page.click('[aria-label="'+name+'"]');
  const jump=i=>page.select('[aria-label="Choose screen"]',String(i));
  const ready=()=>page.evaluate(async()=>{
    document.activeElement.blur();
    await document.fonts.ready;
    await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode();}));
    await Promise.all(document.getAnimations().map(a=>a.finished.catch(()=>{})));
  });
  for (let i=0;i<2;i++) {
    const min=await page.evaluate(()=>{
      const css=getComputedStyle(document.querySelector('.up'));
      const lum=key=>{
        const hex=css.getPropertyValue('--'+key).trim().slice(1);
        const rgb=hex.length===3?[...hex].map(v=>v+v).join(''):hex;
        return [.2126,.7152,.0722].reduce((acc,c,i)=>{
          const n=parseInt(rgb.slice(i*2,i*2+2),16)/255;
          return acc+c*(n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
        },0);
      };
      return Math.min(...['ink page','ink paper','dim page','dim paper','brand page','brand paper','brand tint','on brand','good leaf'].map(pair=>{
        const [x,y]=pair.split(' ').map(lum);
        return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
      }));
    });
    process.stdout.write('Upgrade contrast minimum '+min+'\n');
    assert(min>=4.5);
    await click('Dark mode');
  }
  const path=join(folder,'Tibu 2.0');
  await mkdir(path,{recursive:true});
  for(const width of [390,1440]){
    await page.setViewport({width,height:width===390?844:960});
    for(const i of screens.keys()){
      await jump(i);
      for(const night of [false,true]){
        if(night) await click('Dark mode');
        await click('Present');
        await page.mouse.move(0,0);
        await ready();
        const key=screens[i]+'-'+width;
        const shot=await page.screenshot({type:'jpeg',quality:91,encoding:'base64'});
        if(!night) after[key]='data:image/jpeg;base64,'+shot;
        await writeFile(join(path,key+(night?'-dark':'')+'.jpg'),Buffer.from(shot,'base64'));
        if(!night && (i===0||i===3)) await sample(page,(width===390?'next':'wide')+i,50);
        await page.keyboard.press('Escape');
        if(night) await click('Dark mode');
      }
    }
  }
  const marker='<script type="application/json" id="tibu-review">{';
  const html=await readFile(file,'utf8');
  assert(html.includes(marker));
  await writeFile(file,html.replace(marker,()=>marker+'"after":'+JSON.stringify(after)+','));
  await visit();
  await click('Compare');
  await ready();
  assert.equal((await page.$$('.u-pair img')).length,2);
  await click('Compare at 390');
  await click('Next comparison');
  await ready();
  await page.keyboard.press('Escape');
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.waitForSelector('.up[data-quiet=true]');
  for(const width of [360,390,430,767,768,1023,1024,1280,1440]){
    await page.setViewport({width,height:width<768?844:960});
    for(const i of screens.keys()){
      await jump(i);
      for(const state of ['Loading','Empty','Error','Populated']){
        await page.select('.u-settings label:nth-of-type(2) select',state);
        const errors=await page.evaluate(s=>{
          const err=[];
          if (!document.querySelector(({Loading:'.u-loading',Empty:'.u-feedback',Error:'.u-feedback',Populated:'main>:first-child'})[s])) err.push('missing '+s);
          const root=document.querySelector('.u-scroll');
          if (root.scrollWidth>root.clientWidth+1||document.documentElement.scrollWidth>innerWidth) err.push('overflow');
          for(const el of document.querySelectorAll('button,select,input,textarea')){
            if(!el.getClientRects().length)continue;
            const r=el.getBoundingClientRect();
            if(r.width<43.9||r.height<43.9)err.push('size '+el.outerHTML.slice(0,76));
            if(!el.textContent.trim()&&!el.getAttribute('aria-label')&&!el.labels?.length)err.push('label '+el.outerHTML.slice(0,76));
          }
          if(document.getAnimations().length)err.push('motion');
          return err;
        },state);
        for(const err of errors)issues.add(width+' '+screens[i]+' '+err);
      }
    }
    process.stdout.write('Upgrade checked '+width+' × 8 screens × 4 states\n');
  }
  process.stdout.write('Upgrade issues '+JSON.stringify([...issues].slice(0,20))+'\n');
  assert.equal(issues.size,0);
  await page.close();
}
