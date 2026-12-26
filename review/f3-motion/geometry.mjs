import assert from 'node:assert/strict';

export default async function geometry(page,url,center,touch){
  const failures=[];
  const widths=[320,360,375,390,393,412,430,767,768,1023,1024,1280,1440];
  const counters={runs:0,frames:0,transfers:0};
  for(const w of widths)for(const rotated of [false,true])for(const large of [false,true]){
    const h=w>850?844:Math.max(720,w+130);
    const width=rotated?h:w,height=rotated?w:h;
    try{
    await page.setViewport({width,height,hasTouch:true,isMobile:true,isLandscape:width>height});
    await page.goto(url);
    await page.waitForSelector('.s-studio select');
    await page.addStyleTag({content:`
      :root{--safe-left:9px;--safe-right:13px;--safe-top:12px}
      .u-app{--safe:16px}
      ${large?'.s-studio,.up,.u-find input,.u-head .u-tag,.u-meta strong{font-size:24px!important}':''}
    `});
    const choose=i=>page.select('.s-studio select',String(i));
    if(large)await page.click('.s-content .s-row:nth-of-type(2) button:nth-child(2)');
    await choose(2);
    const [x,y]=await center('.s-press');
    const source=()=>page.$eval('.s-press img',img=>img.src);
    const first=await source();
    await touch('touchStart',x,y);
    await touch('touchMove',x,y-24);
    await touch('touchCancel');
    assert.equal(await source()===first,true,'scroll activated card');
    assert.equal(await page.$('.s-press[data-down]'),null);
    await page.tap('.s-press');
    assert.equal(await source()!==first,true,'tap missed '+width+'x'+height);
    process.stdout.write('Check mobile '+width+'x'+height+' expanded '+large+'\n');
    const stats=await page.evaluate(async (large)=>{
      const $=s=>document.querySelector(s);
      const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      const choose=async i=>{
        const el=$('.s-studio select');
        el.value=i;el.dispatchEvent(new Event('change',{bubbles:true}));await raf();
      };
      let frames=0,transfers=0;
      function inside(el,container){
        const b=el.getBoundingClientRect(),r=container.getBoundingClientRect();
        if(b.width<1||b.left<Math.max(0,r.left)-1||b.right>Math.min(innerWidth,r.right)+1)
          throw Error([el.className,'outside',container.className,b.x,b.width,r.x,r.width,innerWidth,innerHeight,large].join(' '));
      }
      function check(){
        frames++;
        for(const el of document.querySelectorAll('.mobile-frame,.mobile-tones,.s-press,.s-shared,.mobile-search,.u-grid .u-shot,[data-hero],.u-gallery,.u-head .u-find,.mobile-transfer')){
          if(!el.offsetWidth)continue;
          inside(el,el.closest('section:not(.u-content),.u-scroll')||$('.s-panes section,.u-scroll'));
          if(el.matches('.mobile-frame,.mobile-transfer,.u-shot,[data-hero]')){
            const img=el.querySelector('img');
            if(img&&!img.closest('[data-cell]'))inside(img,el);
          }
          if(el.matches('.mobile-transfer')){
            const r=el.getBoundingClientRect();
            if(Math.abs(r.width-r.height)>2)throw Error('aspect changed');
          }
        }
      }
      async function sample(expect=false){
        await raf();
        const player=$('.mobile-transfer')?.getAnimations()[0];
        if(expect&&!player)throw Error('No shared handoff '+transfers+' at '+innerWidth+'x'+innerHeight+' large='+large);
        if(player)transfers++;
        const list=document.getAnimations().filter(a=>a.effect.getTiming().iterations===1);
        for(const a of list)a.pause();
        for(const t of [0,.08,.2,.35,.5,.65,.8,.95,1]){
          for(const a of list)a.currentTime=a.effect.getTiming().duration*t;
          check();
        }
        for(const a of list)if(a.playState!=='idle')a.finish();
        await raf();
      }
      const button=$('.s-press');
      button.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true}));
      await sample();
      button.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,isPrimary:true}));
      button.click();button.click();await sample();
      await choose(6);
      $('.s-shared').scrollIntoView({block:'center'});
      await raf();
      $('.s-shared').click();await sample(true);
      $('.s-shared').click();await sample(true);
      $('.s-shared').click();await raf();$('.s-shared').click();await sample();
      await choose(8);
      $('.mobile-tones button').click();await sample();
      const pic=$('.mobile-tones img');
      if(getComputedStyle(pic).objectFit!=='contain')throw Error('cropped image');
      await choose(14);
      const input=$('.mobile-search input'),box=$('.s-scroller');
      input.focus({preventScroll:true});
      for(const [y,small] of [[135,true],[130,true],[134,true],[85,false]]){
        box.scrollTop=y;await raf();await sample();
        if($('.mobile-search').dataset.small!==String(small)||document.activeElement!==input)throw Error('sticky focus/threshold '+y);
      }
      $('.s-studio header .s-action').click();await raf();
      const root=$('.u-scroll');
      if(large)$('.up').dataset.slow='true';
      root.scrollTop=130;await raf();await sample();
      root.scrollTop=20;await raf();await sample();
      const menu=$('[aria-label="Choose screen"]');
      menu.value=1;menu.dispatchEvent(new Event('change',{bubbles:true}));await raf();
      const card=$('.u-grid .u-card');
      card.scrollIntoView({block:'center'});await raf();await raf();
      const offset=root.scrollTop;
      card.click();await sample(true);
      $('[data-hero]').click();await raf();
      const close=document.querySelector('dialog[open]');
      if(close){close.dispatchEvent(new Event('cancel'));await raf();}
      history.back();
      for(let i=0;i<25&&!$('.u-grid .u-card');i++)await raf();
      await sample(true);
      if(Math.abs(root.scrollTop-offset)>2)throw Error('scroll restoration '+root.scrollTop+' vs '+offset);
      return {frames,transfers};
    },large);
    counters.runs++;counters.frames+=stats.frames;counters.transfers+=stats.transfers;
    if(large&&rotated)process.stdout.write('Mobile pass '+w+' '+JSON.stringify(counters)+'\n');
    }catch(error){
      const message=width+'x'+height+' enlarged '+large+' '+error.message.slice(0,165);
      if(failures.length<8)process.stdout.write('Geometry failure '+message+'\n');
      failures.push(message);
    }
  }
  assert.equal(failures.length,0,failures.slice(0,5).join(' / '));

  const viewport={width:390,height:844,isMobile:true,hasTouch:true};
  await page.setViewport(viewport);
  await page.goto(url);
  await page.waitForSelector('.s-studio select');
  await page.select('.s-studio select','6');
  await page.tap('.s-shared');
  await page.waitForSelector('.mobile-transfer');
  await page.setViewport({...viewport,width:844,height:390,isLandscape:true});
  await page.waitForSelector('.mobile-transfer',{hidden:true});
  assert.equal(await page.$eval('.s-shared img',el=>getComputedStyle(el).visibility),'visible');
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.waitForSelector('.s-studio[data-quiet=true]');
  await page.tap('.s-shared');
  assert.equal(await page.$('.mobile-transfer'),null);
  await page.tap('.s-studio header .s-action');
  await page.select('[aria-label="Choose screen"]','1');
  const field='.u-head .u-small .u-find input';
  await page.tap(field);
  await page.keyboard.type('cake');
  await page.$eval('.u-scroll',root=>{root.scrollTop=90;});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  assert.equal(await page.$eval(field,el=>el===document.activeElement&&el.value==='cake'),true);
  await page.$eval('.u-filters button',el=>el.click());
  await page.waitForSelector('.u-filters button[aria-pressed=true]');
  await page.tap('.u-grid .u-card');
  await page.waitForSelector('[data-hero]');
  assert.equal(await page.$('.mobile-transfer'),null);
  await page.evaluate(()=>history.back());
  await page.waitForSelector('.u-grid .u-card');
  assert.equal(await page.$('.mobile-transfer'),null);
  assert.equal(await page.$eval(field,el=>el.value),'cake');
  assert.equal(await page.$eval('.u-filters button',el=>el.getAttribute('aria-pressed')),'true');
  process.stdout.write('PASS query, focus and active filter survive scroll or Back as appropriate\n');
  process.stdout.write('PASS resize, reverse, reduced lab and marketplace\n');
}
