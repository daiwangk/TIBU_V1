import { strict as assert } from 'node:assert';
import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { sample } from './current.mjs';

export async function refinements({page, folder, jump, click, ready, issues}) {
  const dir=join(folder,'Refinements');
  await mkdir(dir,{recursive:true});
  for (const w of [390,1440]) {
    await copyFile('src/pages/dev/motion/upgrade/review/home-'+w+'.jpg',join(dir,'Before-Home-'+w+'.jpg'));
    await copyFile(join(folder,'Tibu 2.0','Home-'+w+'.jpg'),join(dir,'After-Home-'+w+'.jpg'));
  }
  await page.setViewport({width:390,height:844});
  await jump(0);
  await click('Preview options');
  await page.click('.u-settings input[type=checkbox]');
  await page.click('.u-settings .u-primary');
  await jump(1);
  await click('Present');
  const snap=async name=>{
    await page.mouse.move(0,0);
    await ready();
    await page.screenshot({path:join(dir,name+'.jpg'),quality:90});
    await sample(page,name,55);
  };
  await snap('Seller-cards');
  const sizes=await page.$$eval('.u-shot [data-upload=true] img',imgs=>imgs.map(img=>[img.naturalWidth,img.naturalHeight,getComputedStyle(img).objectFit]));
  assert.equal(sizes.length,4);
  assert(sizes.every(([w,h,fit])=>w>0&&h>0&&fit==='contain'));
  process.stdout.write('Review seller photos '+JSON.stringify(sizes)+'\n');
  for(const i of [0,1,2,3]){
    await page.click('[data-card="'+i+'"] .u-card');
    await ready();
    assert(await page.$('[data-hero] [data-upload=true]'));
    if(i===0)await snap('Seller-portrait');
    await click('View full photo');
    await ready();
    assert(await page.$eval('.u-closeup img',img=>getComputedStyle(img).objectFit==='contain'));
    if(i===2)await snap('Seller-panorama');
    await page.keyboard.press('Escape');
    if(i===0){
      await click('Photo 2');
      assert(await page.$eval('[data-hero] img',async el=>{await el.decode();return el.naturalWidth>el.naturalHeight;}));
      await page.click('.u-report');
      await page.type('.u-sheet textarea','Local report');
      await page.keyboard.press('Escape');
      await page.click('.u-report');
      assert.equal(await page.$eval('.u-sheet textarea',n=>n.value),'Local report');
      await page.keyboard.press('Escape');
    }
    await page.click('.u-small [aria-label="Back"]');
  }
  await page.keyboard.press('Escape');
  await jump(0);
  await page.click('.u-small .u-location');
  await page.click('.u-sheet .u-secondary');
  await page.click('.u-sheet .u-primary');
  assert(await page.$eval('.u-small .u-location',n=>n.textContent.includes('Bandra')));
  await page.reload();
  await page.waitForSelector('.u-hero');
  await click('Present');
  let passes=0;
  for (const [w,h] of [[360,740],[390,844],[430,932],[767,844],[768,1024],[1023,820],[1024,768],[1280,800],[1440,960],[844,390],[390,430]]) {
    await page.setViewport({width:w,height:h});
    for(const scale of [1,1.5,2]){
      for(const i of [0,3,4,5]){
        await page.keyboard.press('Escape');
        await jump(i);
        await click('Present');
        const failures=await page.evaluate(async({scale,w,h,i})=>{
          const app=document.querySelector('.u-app');
          const scroll=app.querySelector('.u-scroll');
          const bottom=scale===1?0:34;
          const side=w>h && w<1024 && scale>1?44:0;
          app.style.setProperty('--safe',bottom+'px');
          app.style.setProperty('--safe-top',scale===1||w>h?'0px':'36px');
          app.style.setProperty('--safe-left',side+'px');
          app.style.setProperty('--safe-right',side+'px');
          const bar=[...app.querySelectorAll('.u-contact,.u-dock')].find(b=>b.offsetWidth);
          const err=[];
          const controls=bar?[...bar.querySelectorAll('button')]:[];
          controls.forEach(b=>b.style.removeProperty('font-size'));
          const base=controls.map(b=>parseFloat(getComputedStyle(b).fontSize));
          controls.forEach((b,j)=>{b.style.fontSize=(scale*base[j])+'px';});
          const rect=n=>n.getBoundingClientRect();
          const limit=rect(scroll);
          if(limit.height<110)err.push('scroll height '+limit.height);
          if(bar){
            const b=rect(bar);
            if(!bar.classList.contains('u-inline') && (b.top<limit.bottom-.5||b.bottom>innerHeight-bottom+.5))err.push('obscured');
            if(b.left<side-.5||b.right>innerWidth-side+.5||bar.scrollWidth>bar.clientWidth+1)err.push('bar overflow');
            for(const c of controls){
              const a=rect(c);
              if(a.width<44||a.height<44||c.scrollWidth>c.clientWidth+1||c.scrollHeight>c.clientHeight+1)err.push('clipped '+c.textContent);
            }
          }else if(w<1024||[3,4].includes(i))err.push('no bar');
          const last=[...app.querySelectorAll('main button')].filter(b=>b.offsetWidth).at(-1);
          last.focus({preventScroll:true});
          last.scrollIntoView({block:'end'});
          await new Promise(done=>requestAnimationFrame(done));
          const a=rect(last);
          if(a.bottom>limit.bottom+1||a.top<limit.top-.5||!last.contains(document.elementFromPoint(a.left+a.width/2,a.top+a.height/2)))err.push('last control');
          return err;
        },{scale,w,h,i});
        for(const message of failures)issues.add([w,h,scale,i,message].join('/'));
        if(w===390&&h===844&&i===4&&scale===2)await snap('Contact-200');
        passes++;
      }
    }
  }
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true,deviceScaleFactor:1});
  await page.reload();
  await page.waitForSelector('.u-hero');
  await click('Present');
  await ready();
  const clearance=await page.evaluate(()=>{
    const bottom=document.querySelector('.u-scroll').getBoundingClientRect().bottom;
    return Math.round(bottom-document.querySelector('.u-latest b').getBoundingClientRect().bottom);
  });
  process.stdout.write('Review touch 390 first price clearance '+clearance+'px\n');
  assert(clearance>=0);
  await sample(page,'touch',60);
  await page.tap('.u-small .u-exit');
  await page.waitForSelector('[aria-label="Present"]');
  process.stdout.write('Review navigation and contact geometry '+passes+' cases, 100/150/200% bar text, safe insets, short and landscape views\n');
}