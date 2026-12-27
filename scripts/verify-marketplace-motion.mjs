import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const [tools, folder] = process.argv.slice(2);
const req = createRequire(createRequire(resolve(tools, 'package.json')).resolve('lighthouse'));
const { launch } = await import(req.resolve('puppeteer-core'));
const browser = await launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const log = (...args) => process.stdout.write(args.join(' ') + '\n');
try {
  const errors = [];
  const newPage = async () => {
    const page = await browser.newPage();
    page.setDefaultTimeout(5500);
    page.on('pageerror', e => errors.push(e.message.slice(0, 100)));
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push('Network request'); });
    return page;
  };
  let page = await newPage();
  const file = pathToFileURL(join(folder, 'Tibu-F3.html')).href;
  const client = await page.createCDPSession();
  const touch = (type, points = []) => client.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x, y], id) => ({ id: id + 1, x, y })),
  });
  const wait = selector => page.waitForSelector(selector, { visible: true });
  const centre = selector => page.$eval(selector, node => {
    const r = node.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  const frames = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true)))));
  const photo = async label => {
    const data = await page.screenshot({ path: join(folder, label + '.jpg'), type: 'jpeg', quality: 82, encoding: 'base64' });
    for (let i = 0; i < data.length; i += 5900) log('Frame', label, data.slice(i, i + 5900));
  };
  const open = async route => {
    await page.goto('about:blank');
    await page.goto(file + '#' + route);
    await wait('.product-link');
    await page.evaluate(() => document.fonts.ready);
    await frames();
  };
  await page.evaluateOnNewDocument(() => {
    new MutationObserver(() => {
      document.querySelector('.photo-transfer')?.getAnimations()[0]?.pause();
    }).observe(document, {childList:true,subtree:true});
  });
  const sample = async () => {
    await page.waitForSelector('.photo-transfer');
    return page.$eval('.photo-transfer', canvas => {
      const player = canvas.getAnimations()[0];
      player.pause();
      const widths = [];
      for (const t of [0, .1, .25, .4, .5, .65, .8, .95, 1]) {
        player.currentTime = player.effect.getTiming().duration * t;
        const b = canvas.getBoundingClientRect();
        if (b.left < -1 || b.right > innerWidth + 1 || Math.abs(b.width - b.height) > 1 ||
            document.documentElement.scrollWidth > innerWidth + 1) throw Error('Escaped at '+t+' '+b.x+' '+b.width);
        widths.push(Math.round(b.width));
      }
      player.finish();
      return widths;
    });
  };
  const card = '.marketplace-search .product-link';
  const enlarge = '[aria-label="Enlarge photo"]';
  for (const width of [320,360,375,390,393,412,430,767,768,1023,1024,1280,1440,1536,1920]) {
    log('Start motion', width);
    await page.setViewport({width,height:844,isMobile:width<768,hasTouch:true});
    await client.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34,left:6,right:6,top:8}});
    await open('/search?tab=products&sort=newest');
    const img = card+' .product-media img';
    await page.$eval(img, async node => {node.scrollIntoView({block:'center'});await node.decode();});
    await frames();
    const [x,y] = await centre(img);
    await touch('touchStart',[[x,y]]);
    await touch('touchMove',[[x,y-30]]);
    await touch('touchCancel');
    await frames();
    assert(page.url().includes('#/search'));
    await page.$eval(img, node => node.scrollIntoView({block:'center'}));
    await frames();
    const offset = await page.evaluate(() => scrollY);
    await page.$eval(card, node => node.click());
    await wait('.gallery-track img');
    const forward = await sample();
    assert(forward.at(-1) > forward[0]);
    assert.equal(await page.$eval('.gallery-track img', el => getComputedStyle(el).objectFit), 'contain');
    if (width === 390) {
      await page.focus(enlarge);
      await page.keyboard.press('Enter');
      await wait('.zoom-stage');
      await page.$eval('.zoom-stage img', el=>el.decode());
      await page.focus('.zoom-stage');
      await page.keyboard.press('=');
      assert.equal(await page.$eval('dialog output',e=>e.textContent),'150%');
      await page.keyboard.press('0');
      const [a,b] = await centre('.zoom-stage');
      const pinch = d=>[[a-d,b],[a+d,b]];
      await touch('touchStart',pinch(26));
      for (const d of [34,44,57]) await touch('touchMove',pinch(d));
      await touch('touchEnd');
      await page.waitForFunction(()=>parseInt(document.querySelector('dialog output').textContent)>160);
      await photo('Zoom-390');
      await page.tap('[aria-label="Reset photo"]');
      assert.equal(await page.$eval('dialog output',e=>e.textContent),'100%');
      await page.keyboard.press('Escape');
      await page.waitForFunction(sel=>document.activeElement.matches(sel),{},enlarge);
      log('PASS pinch, keyboard zoom, reset, Escape and focus return');
    }
    await page.evaluate(()=>history.back());
    await wait(card);
    const back = await sample();
    assert(back[0] > back.at(-1));
    await page.waitForFunction(y=>Math.abs(scrollY-y)<2,{},offset);
    log('PASS contained forward and Back',width,forward.join(','),back.join(','));
  }
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await open('/search?tab=products&sort=newest');
  await page.$eval(card+' img', el=>el.decode());
  await page.$eval(card,el=>el.click());
  await wait('.photo-transfer');
  await page.setViewport({width:844,height:390,isMobile:true,hasTouch:true,isLandscape:true});
  await page.waitForSelector('.photo-transfer',{hidden:true});
  await wait(enlarge);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await page.evaluate(()=>history.back());
  await wait(card);
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  await open('/category/desserts');
  await wait('.collection-rail [aria-current] img');
  await page.$eval('.collection-rail [aria-current] img', img=>{
    const tile=img.parentElement.getBoundingClientRect();
    const r=img.getBoundingClientRect();
    if(r.left<tile.left-1||r.right>tile.right+1) throw Error('Artwork escaped');
  });
  log('PASS interrupted flight on rotation, landscape geometry, category art');
  // Isolate the network-idle accounting from cancelled photo navigations.
  // Keep the same touch viewport, insets, error collection and idle assertion.
  await page.close();
  page = await newPage();
  await page.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
  const searchClient = await page.createCDPSession();
  await searchClient.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom:34,left:6,right:6,top:8}});
  await open('/search?tab=products');
  await page.tap('[aria-label^="Open filters"]');
  await wait('#sort');
  await page.select('#sort','newest');
  await page.tap('[form="filters-form"]');
  await wait('[data-filter="sort"]');
  await page.waitForSelector('dialog[open]',{hidden:true});
  await page.waitForSelector('.marketplace-search .product-link');
  await page.waitForNetworkIdle();
  await page.focus('.marketplace-search input');
  for (const [y,compact] of [[170,true],[164,true],[172,true],[120,false]]) {
    await page.evaluate(top=>scrollTo({top,behavior:"instant"}),y);
    await frames();
    log('Scroll request',y,'actual',await page.evaluate(()=>scrollY));
    assert.equal(await page.evaluate(()=>scrollY),y);
    await page.waitForFunction(value=>document.documentElement.hasAttribute('data-compact')===value,{},compact);
    assert(await page.evaluate(()=>document.activeElement.matches('.marketplace-search input')));
  }
  await page.evaluate(()=>scrollTo({top:360,behavior:"instant"}));
  await frames();
  await page.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations===1).map(a=>a.finished.catch(()=>{}))));
  await photo('Compact-390');
  assert(page.url().includes('sort=newest'));
  await page.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
  await page.$eval(card,el=>el.click());
  await wait(enlarge);
  assert.equal(await page.$('.photo-transfer'),null);
  assert.deepEqual(errors,[]);
  log('PASS filter selection, scroll hysteresis, search focus and reduced motion');
} finally {
  await browser.close();
}
