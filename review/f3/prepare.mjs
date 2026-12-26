import { readFile, writeFile } from 'node:fs/promises';
const file='src/pages/dev/motion/upgrade/review/inspect.mjs';
const tests=await readFile(file,'utf8');
const extra=`
  for(const width of [390,1440]){
    await page.setViewport({width,height:width===390?844:960});
    await jump('intro');
    await click('Present');
    for(let i=0;i<4;i++){
      await ready();
      if(width===390) after['ref'+(i+1)]='data:image/jpeg;base64,'+await page.screenshot({type:'jpeg',quality:86,encoding:'base64'});
      await page.screenshot({path:join(path,'Welcome-'+i+'-'+width+'.jpg'),quality:86});
      if(width===390)await sample(page,'intro'+i);
      await page.click(i===0?'.f3-mark':'.f3-slide .u-primary');
    }
    await jump(3);
    await page.focus('[data-hero]');
    await page.keyboard.press('ArrowRight');
    assert(await page.$('[aria-label="Photo 2"][aria-pressed=true]'));
    await page.keyboard.press('ArrowLeft');
    assert(await page.$('[aria-label="Photo 1"][aria-pressed=true]'));
    await jump(4);
    await click('Present');
    const capture=async(num,selector,delta=0)=>{
      await page.evaluate((sel,extra)=>{
        const root=document.querySelector('.u-scroll');
        const el=document.querySelector(sel);
        root.scrollTop+=el.getBoundingClientRect().top-document.querySelector('.u-head').getBoundingClientRect().bottom+extra;
      },selector,delta);
      await ready();
      const bytes=await page.screenshot({type:'jpeg',quality:89,encoding:'base64'});
      await writeFile(join(path,'Reference-'+num+'-'+width+'.jpg'),Buffer.from(bytes,'base64'));
      if(width===390){after['ref'+num]='data:image/jpeg;base64,'+bytes;await sample(page,'ref'+num);}
    };
    await ready();
    await capture(8,'.f3-sticky');
    await page.click('[role=tab]:nth-of-type(2)');
    await page.waitForSelector('.f3-clips');
    await ready();
    await capture(7,'.f31-stats');
    await capture(9,'.f3-sticky',24);
    if(width===390){
      const gap=await page.evaluate(()=>document.querySelector('.f3-sticky').getBoundingClientRect().top-document.querySelector('.u-head').getBoundingClientRect().bottom);
      process.stdout.write('Pinned shop tab gap '+gap+'px at 390\\n');
      assert(Math.abs(gap)<=6);
    }
    await page.screenshot({path:join(path,'Videos-'+width+'.jpg'),quality:86});
    if(width===390) await sample(page,'videos');
    await page.click('.f3-clips button');
    assert(await page.$('.f3-clips button[aria-pressed=true]'));
    await page.keyboard.press('Escape');
    await jump(0);
    await click('Present');
    await page.click('.u-near button');
    await page.waitForSelector('dialog[open] .u-primary');
    await page.click('dialog[open] .u-primary');
    await page.waitForSelector('.f31-shops + .f31-shops');
    await ready();
    await capture(10,'.f31-shops');
    await page.keyboard.press('Escape');
  }
  after.ref5=after['Category-390'];
  after.ref6=after['Storefront-390'];
`;
await writeFile(file,tests.replace('  const marker=',extra+'  const marker=')
  .replace('if(i===0&&!night){','if(i>0&&i<8&&!night&&width===390)await sample(page,"screen"+i); if(i===0&&!night){')
  .replaceAll('document.getAnimations().map','document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map'));
