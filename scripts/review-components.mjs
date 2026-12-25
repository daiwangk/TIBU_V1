/** Render the same isolated examples with the base and candidate controls. */
import { strict as assert } from 'node:assert';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const [tools, folder, ref] = process.argv.slice(2);
const before = ref === 'base';
const name = before ? 'Before' : 'F1';
const file = join(folder, 'Tibu-' + name + '.html');
await mkdir(folder, { recursive: true });
const { output } = await build({
  root: process.cwd(), envDir: false, publicDir: false, mode: 'component-review',
  build: {
    write: false, cssCodeSplit: false, assetsInlineLimit: 1000000,
    rolldownOptions: { input: resolve('src/pages/dev/review/entry.jsx'), output: { codeSplitting: false } },
  },
});
const chunks = output.filter(asset => asset.type === 'chunk');
const css = output.filter(asset => asset.fileName.endsWith('.css')).map(asset => asset.source).join('\n');
assert.equal(chunks.length, 1);
assert(css);
assert(!chunks[0].moduleIds.some(id => /services\/(mock|supabase)\//.test(id)));
const photos = {};
for (const id of ['cakes','crochet','jewellery','candles']) {
  photos[id] = 'data:image/jpeg;base64,' + await readFile('src/services/mock/demo-media/' + id + '.jpg','base64');
}
const js = chunks[0].code.replaceAll('</script', '<\\/script');
await writeFile(file, `<!doctype html><html lang="en-IN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Tibu · ${name}</title>
<style>${css}</style></head><body><div id="root"></div>
<script type="application/json" id="review-photos">${JSON.stringify(photos)}</script>
<script type="module">${js}</script></body></html>`);
const req = createRequire(createRequire(resolve(tools,'package.json')).resolve('lighthouse'));
const { launch } = await import(pathToFileURL(req.resolve('puppeteer-core')));
const browser = await launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const log = line => process.stdout.write(line + '\n');
const failures = new Set();
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(4500);
  p.on('pageerror', e => failures.add(e.message));
  p.on('request', r => { if (!/^(data|blob|file):/.test(r.url())) failures.add('External request'); });
  const click = async label => {
    const target = await p.waitForFunction(text => Array.from(document.querySelectorAll('button'))
      .find(b => b.offsetWidth && (b.getAttribute('aria-label') || b.textContent.trim()) === text), {}, label);
    await target.asElement().click();
  };
  const ready = () => p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(Array.from(document.images, img => img.decode()));
    await Promise.all(document.getAnimations().filter(a => a.effect.getTiming().iterations !== Infinity)
      .map(a => a.finished.catch(() => {})));
  });
  async function capture(key, sample = false) {
    await p.mouse.move(0, 0);
    await ready();
    await p.screenshot({path: join(folder, name + '-' + key + '.png'), fullPage: true});
    if (sample) {
      const jpeg = await p.screenshot({type:'jpeg', quality:48, fullPage:true, encoding:'base64'});
      for (const part of jpeg.match(/.{1,6000}/g)) log('Frame ' + name + key + ' ' + part);
    }
  }
  await p.goto(pathToFileURL(file).href);
  await p.waitForSelector('#rv-price');
  for (const width of [390,1440]) {
    await p.setViewport({width,height:width===390?844:960});
    await capture(String(width), !before || width===390);
    await click('Dark mode');
    await capture(width+'-dark', !before && width===390);
    await click('Light mode');
  }
  if (!before) {
    await p.setViewport({width:390,height:844});
    for (const mode of ['Dark mode','Light mode']) {
      const contrast=await p.evaluate(()=>{
        const luminance = color => {
          const [r,g,b]=color.match(/\d+/g).map(v=>Number(v)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);
          return r*.2126+g*.7152+b*.0722;
        };
        return Math.min(...['.ui-action[data-size=lg]','#rv-price','.rv-maker strong','.rv-maker > span:last-child','.rv-caption h2','.rv-image > span:last-child','.ui-tabs button[aria-selected=false]'].map(sel=>{
          let el=document.querySelector(sel);
          const fg=luminance(getComputedStyle(el).color);
          while (getComputedStyle(el).backgroundColor==='rgba(0, 0, 0, 0)') el=el.parentElement;
          const bg=luminance(getComputedStyle(el).backgroundColor);
          return (Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05);
        }));
      });
      log('Review lowest sampled contrast '+contrast.toFixed(2));
      assert(contrast>=4.5);
      await click(mode);
    }
    await p.focus('#review-tab-Details');
    await p.keyboard.press('ArrowRight');
    await p.waitForSelector('#rv-today');
    assert.equal(await p.evaluate(()=>document.activeElement.id),'review-tab-Options');
    await click('Delivery');
    assert(await p.$eval('button.ui-chip[aria-pressed=true]:last-child',e=>e.textContent==='Delivery'));
    await p.focus('#rv-today');
    await p.keyboard.press('Space');
    assert.equal(await p.$eval('#rv-today',e=>e.getAttribute('aria-checked')), 'false');
    await p.focus('#review-tab-Options');
    await p.keyboard.press('Home');
    await p.focus('#rv-price');
    await p.keyboard.press('End');
    await p.keyboard.type('x');
    assert(await p.$eval('#rv-price',e=>!!document.getElementById(e.getAttribute('aria-describedby'))));
    assert(await p.$('[role=tabpanel] button[disabled]'));
    await click('Options');
    await click('Details');
    assert.equal(await p.$eval('#rv-price',e=>e.value),'1250x');
    await p.focus('#rv-price');
    await p.keyboard.press('End');
    await p.keyboard.press('Backspace');
    await click('Preview listing');
    await p.waitForSelector('dialog[open]');
    await ready();
    await p.screenshot({path:join(folder,'F1-Sheet.png')});
    await p.keyboard.press('Escape');
    await p.waitForFunction(()=>document.activeElement.textContent.trim()==='Preview listing');
    await click('Reset example');
    await click('Reset');
    assert(await p.$('[role=switch][aria-checked=true]'));
    await click('Daisy crochet tote');
    await click('Save product');
    // Wait for the Sonner action to be in view and hit-testable.
    await p.waitForFunction(() => {
      const b = document.querySelector('[data-sonner-toast] [data-button]');
      if (!b) return false;
      const r = b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
    });
    await click('Undo');
    await p.waitForSelector('[aria-label="Save product"]');
    await click('Feedback');
    assert(await p.$('[aria-busy=true][disabled]'));
    await click('Error');
    await click('Try again');
    assert.equal(await p.$eval('a[aria-disabled=true]',e=>e.hasAttribute('href')),false);
    await p.goto(pathToFileURL(file).href);
    await p.emulateMediaFeatures([{name:'prefers-reduced-motion',value:'reduce'}]);
    await p.waitForSelector('#rv-price');
    await p.evaluate(()=>scrollTo(0,0));
    await p.keyboard.press('Tab');
    assert(await p.evaluate(()=>document.activeElement.matches('button:focus-visible')));
    const ax = await p.accessibility.snapshot();
    assert(JSON.stringify(ax).includes('Product name'));
    log('Review keyboard, accessible names, focus return, gate, draft, toggle, validation, recovery and Undo passed');
    let count=0;
    for (const width of [360,390,430,767,768,1023,1024,1280,1440]) {
      await p.setViewport({width,height:844});
      for (const night of [false,true]) {
        for (const state of ['Details','Options','Loading','Empty','Error','Ready']) {
          if(state==='Loading')await click('Feedback');
          await click(state);
          const issues=await p.evaluate(()=>{
            const errors=[];
            if(document.documentElement.scrollWidth>innerWidth+1)errors.push('page overflow');
            for(const el of document.querySelectorAll('button,input,textarea,select,a[role=link]')){
              const rect=el.getBoundingClientRect();
              if(!rect.width)continue;
              if(rect.width<43.9||rect.height<43.9)errors.push('target '+el.outerHTML.slice(0,55));
              if(!el.textContent.trim()&&!el.getAttribute('aria-label')&&!el.labels?.length)errors.push('name '+el.tagName);
            }
            if(document.getAnimations().some(a=>a.playState==='running'))errors.push('motion');
            return errors;
          });
          for(const issue of issues)failures.add([width,night,state,issue].join(' '));
          if(width===390&&!night&&state!=='Details')await capture(state);
          count++;
        }
        await click(night?'Light mode':'Dark mode');
      }
    }
    await click('Details');
    for (const width of [360,768,1024,1440]) {
      await p.setViewport({width,height:844});
      await p.evaluate(()=>{document.documentElement.style.fontSize='200%'});
      await ready();
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Large type overflow at '+width);
      await p.evaluate(()=>{document.documentElement.style.removeProperty('font-size')});
    }
    log('Review enlarged text passed at 360, 768, 1024 and 1440');
    await p.setViewport({width:390,height:844,isMobile:true,hasTouch:true});
    await p.reload();
    await p.waitForSelector('#rv-today');
    await ready();
    await p.tap('#rv-today');
    await p.waitForSelector('#rv-today[aria-checked=false]');
    const imageSelector='.rv-image > span:first-child';
    const height = () => p.$eval('.rv-image', el=>el.getBoundingClientRect().height);
    const original = await height();
    await p.$eval(imageSelector+' img', img=>img.dispatchEvent(new Event('error')));
    await p.waitForSelector(imageSelector+' svg[role=img]');
    assert.equal(await height(),original);
    await p.tap('[aria-label="Daisy crochet tote"]');
    await p.waitForSelector(imageSelector+' img');
    await ready();
    assert.equal(await height(),original);
    log('Review touch switch and photo failure/recovery with reserved dimensions passed');
    log('Review '+count+' combinations across all nine widths, themes, controls and four feedback states');
  }
  log('Review '+name+' issues '+JSON.stringify([...failures].slice(0,10)));
  assert.equal(failures.size,0);
} finally {
  await browser.close();
}
