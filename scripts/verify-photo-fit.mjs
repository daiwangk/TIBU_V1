/** Fixture-only audit. Run against two detached, offline marketplace builds. */
import { writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const [tools, before, after] = process.argv.slice(2);
const req = createRequire(createRequire(resolve(tools, 'package.json')).resolve('lighthouse'));
const {launch} = await import(req.resolve('puppeteer-core'));
const browser = await launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const widths = [320,360,375,390,393,412,430,767,768,1023,1024,1280,1440,1536,1920];
const slugs = ['desserts','handmade','crochet','jewellery','fashion','gifts'];
const log = s => process.stdout.write(s+'\n');
const pairs = [];
try {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', err => errors.push(err.message.slice(0,80)));
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push('Network access'); });
  page.setDefaultTimeout(8000);
  const size = width => page.setViewport({width,height:960});
  for (const [version,dir] of [['before',before],['after',after]]) {
    const check = version==='after';
    const open = async (path,selector) => {
      await page.goto('about:blank');
      await page.goto(pathToFileURL(join(dir,'Tibu-F3.html')).href+'#'+path);
      await page.waitForSelector(selector);
      await page.waitForNetworkIdle();
      await page.evaluate(()=>document.fonts.ready);
    };
    const shot = async (selector,label) => {
      const el=await page.waitForSelector(selector);
      await el.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
      await el.evaluate(n=>Promise.all([...n.querySelectorAll('img')].map(img=>{img.loading='eager';return img.decode();})));
      const data=await el.screenshot({type:'jpeg',quality:89,encoding:'base64',path:join(after,version+'-'+label+'.jpg')});
      if(check) {
        pairs.push(label);
        if(!label.startsWith('business-')) {
          for(let i=0;i<data.length;i+=5400)log('Fit '+label+' '+data.slice(i,i+5400));
        }
      }
    };
    await size(390);
    await open('/','.home-row .product-link');
    // Derive stress inputs from local seller photos, never from hosted records.
    const media=await page.evaluate(async()=>{
      const imgs=[...document.querySelectorAll('.home-row .product-media img')].slice(0,4);
      await Promise.all(imgs.map(img=>{img.loading='eager';return img.decode();}));
      return Promise.all(imgs.map(async(img,i)=>{
        img.loading="eager";await img.decode();
        const c=document.createElement('canvas');
        c.width=[480,300,620,840][i];
        c.height=[480,520,400,240][i];
        // Repeat complete subjects across panoramic inputs, so CSS crops
        // are distinguishable from a seller's existing composition.
        if(i===3) {
          for (let n=0;n<4;n++) c.getContext('2d').drawImage(imgs[n],n*210,15,210,210);
          return c.toDataURL('image/png');
        }
        const k=Math.max(c.width/img.naturalWidth,c.height/img.naturalHeight);
        const w=img.naturalWidth*k,h=img.naturalHeight*k;
        c.getContext('2d').drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h);
        return c.toDataURL('image/jpeg',.93);
      }));
    });
    assert.equal(media.length,4);
    const inspect = async selector=>{
      if(!check)return;
      const bad=await page.$$eval(selector,imgs=>imgs.filter(img=>{
        const b=img.getBoundingClientRect(), p=img.parentElement.getBoundingClientRect();
        return getComputedStyle(img).objectFit!=='contain'||!b.width||!b.height||
          b.left<p.left-1||b.right>p.right+1||b.top<p.top-1||b.bottom>p.bottom+1;
      }).map(img=>img.className));
      assert.deepEqual(bad,[],selector+' outside slot or cropped '+JSON.stringify(bad));
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    };
    const substitute = (selector,urls)=>page.$$eval(selector,async(imgs,urls)=>{
      if(!imgs.length)throw Error('Missing photo');
      await Promise.all(imgs.slice(0,urls.length).map(async(img,i)=>{
        img.loading='eager';img.src=urls[i];await img.decode();
      }));
    },urls);
    for(const w of check?widths:[390,768,1440]) {
      await size(w);
      await inspect('.hero-market img,.home-row .card-media-inner > img');
      if(![390,768,1440].includes(w))continue;
      await shot('.home-row:has(.product-link)','product-row-'+w);
      await shot('.home-hero','hero-'+w);
      await shot('.home-row:has(.business-link)','business-'+w);
    }
    await open('/search?tab=products&sort=newest','.marketplace-search .product-link');
    await substitute('.marketplace-search .product-media img',media);
    for(const w of check?widths:[390,1440]) {
      await size(w);
      await inspect('.marketplace-search .product-media img');
      if(![390,1440].includes(w))continue;
      await page.evaluate(()=>scrollTo(0,0));
      const label='ratios-'+w;
      await page.screenshot({type:'jpeg',quality:90,path:join(after,version+'-'+label+'.jpg')});
      if(check)pairs.push(label);
    }
    const hook = await page.evaluateOnNewDocument(series=>{window.__reviewGallery=series;},[media[1],media[2],media[3],media[0]]);
    await open('/p/berry-bakes-strawberry-cupcakes','.gallery-track img');
    await page.removeScriptToEvaluateOnNewDocument(hook.identifier);
    await shot('.gallery-thumbnails','gallery-thumbnails');
    await inspect('.gallery-thumbnails img');
    await shot('.gallery-track','portrait-gallery');
    await inspect('.gallery-track img');
    await page.click('[aria-label="Enlarge photo"]');
    await page.waitForSelector('.zoom-stage img');
    await shot('.zoom-stage','zoom');
    await inspect('.zoom-stage img');
    await open('/b/berry-bakes','.business-banner-media img');
    for(const w of check?widths:[390,768,1440]){
      await size(w);
      await inspect('.business-banner-media > img');
      if([390,768,1440].includes(w))await shot('.business-banner','cover-'+w);
    }
    for(const [i,label] of [[1,'portrait'],[3,'panorama']]){
      await substitute('.business-banner-media img',[media[i]]);
      await inspect('.business-banner-media > img');
      await shot('.business-banner','cover-'+label);
    }
    await open('/category/desserts','.collection-art > span > img');
    const sample=await page.$eval('.collection-art > span',n=>{const el=n.cloneNode(true);el.querySelector('img').removeAttribute('src');return el.outerHTML;});
    for(const [i,slug] of slugs.entries()) {
      if(i)await open('/category/'+slug,'.collection-art');
      if(!i)for(const w of [390,768,1440,1536,1920]){
        await size(w);
        await shot('.category-banner','banner-desserts-'+w);
      }
      // Hold the actual category layout fixed. Change only the available media slots.
      for(const count of [1,2,3]){
        await page.evaluate(({sample,count})=>{
          document.querySelector('.collection-art').innerHTML=sample.repeat(count);
        },{sample,count});
        const inputs=[media[i%4],media[(i+1)%4],media[(i+2)%4]].slice(0,count);
        await substitute('.collection-art img',inputs);
        for(const w of check?widths:[390,768,1440]){
          await size(w);
          await inspect('.collection-art img');
          if([390,768,1440].includes(w))await shot('.category-banner','banner-'+slug+'-'+count+'-'+w);
        }
      }
      log('PASS '+version+' '+slug+' 1/2/3 photos');
    }
  }
  assert.deepEqual(errors,[]);
  await writeFile(join(after,'Photography.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Photography review</title>
<style>body{margin:1rem auto;max-width:1250px;text-align:center;background:#fffaf6;color:#5a2348;font:600 16px system-ui}select{font:inherit;padding:12px;border-radius:12px;color:inherit}img{display:block;max-width:100%;margin:10px auto 18px}figure{margin:1rem}</style>
<label>Photo comparison <select>${pairs.map(p=>'<option>'+p+'</option>').join('')}</select></label>
<figure>Before<img alt="Previous F3E"></figure><figure>After<img alt="Corrected F3E"></figure>
<script>const s=document.querySelector('select');s.onchange=()=>document.querySelectorAll('img').forEach((img,i)=>img.src=(i?'after-':'before-')+s.value+'.jpg');s.value='banner-desserts-1440';s.onchange()</script></html>`);
  log('PASS photography '+pairs.length+' matched pairs, 270 category checks');
} finally {await browser.close();}
