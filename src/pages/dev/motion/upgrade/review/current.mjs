/** Isolated loopback build using local fixtures. No hosted data. */
import { build, preview } from 'vite';
import { mkdtemp, rm, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { items, makers, categories, labels, screens, initialSaved } from '../catalog.js';

export async function sample(page, name, quality = 52) {
  const jpg = await page.screenshot({ type: 'jpeg', quality, encoding: 'base64' });
  for (let i = 0; i < jpg.length; i += 6000) process.stdout.write('Frame ' + name + ' ' + jpg.slice(i, i + 6000) + '\n');
}

function listingData() {
  const catalog = items.map(p => ({
    id: 'p' + p.id, name: p.name, price: p.price, categorySlug: categories[p.category],
    imageUrl: '/photo/' + p.photo + '.jpg', availableToday: p.today,
    businessId: 'b' + p.maker, businessSlug: 'shop-' + p.maker,
    businessName: makers[p.maker].name, businessRating: makers[p.maker].rating,
    locality: makers[p.maker].area, distanceM: null, businessLogoUrl: null, createdAt: '2026-12-24T10:30:00Z',
    description: p.copy, details: [{ label: 'Size', value: p.size }], deliveryAvailable: true, pickupAvailable: true,
    deliveryTime: 'Same day', images: [{id: 'a', url: '/photo/' + p.photo + '.jpg'}],
  }));
  catalog[0].images.push({ id: 'b', url: '/photo/8.jpg' });
  const shops = makers.map(shop => {
    const products = catalog.filter(p => p.businessId === 'b' + shop.id);
    return { id: 'b' + shop.id, slug: 'shop-' + shop.id, name: shop.name, categorySlug: products[0].categorySlug,
      locality: shop.area, city: 'Mumbai', addressText: shop.area, distanceM: null, rating: shop.rating,
      reviewCount: shop.reviews, description: shop.about, categoryName: labels[items.find(p => p.maker === shop.id).category],
      logoUrl: null, bannerUrl: products[0].imageUrl, products, deliveryAvailable: true, pickupAvailable: true,
      videos: [], images: [], availableToday: true, status: 'approved', approvedAt: '2026-12-23T10:30:00Z' };
  });
  return { catalog, shops, saved: initialSaved };
}

export async function current(browser, folder) {
  const scratch = await mkdtemp(join(tmpdir(), 'tibu-reference-'));
  const page = await browser.newPage();
  let server;
  const data = { references: {}, photos: {} };
  try {
    const bytes = await readFile('src/pages/dev/motion/upgrade/assets/collection.png','base64');
    data.photos = await page.evaluate(async source => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + source;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 410;
      const ctx = canvas.getContext('2d');
      return Object.fromEntries(Array.from({length:9},(_,i) => {
        ctx.drawImage(img, (i%3)*418+4, Math.floor(i/3)*418+4, 410,410,0,0,410,410);
        return [i,canvas.toDataURL('image/jpeg',.93)];
      }));
    }, bytes);
    for (const id of ['cakes','candles','crochet','jewellery']) {
      data.photos[id] = 'data:image/jpeg;base64,' + await readFile('src/services/mock/demo-media/' + id + '.jpg','base64');
    }
    const asset = name => readFile('src/pages/dev/motion/upgrade/assets/'+name+'.png','base64');
    const extra = await page.evaluate(async(home,seller)=>{
      const load = async bytes=>{
        const img=new Image();
        img.src='data:image/png;base64,'+bytes;
        await img.decode();
        return img;
      };
      const scene=await load(home), samples=await load(seller);
      function jpeg(img,x,y,w,h,scale=1,quality=.86){
        const c=document.createElement('canvas');
        c.width=Math.round(w*scale);
        c.height=Math.round(h*scale);
        c.getContext('2d').drawImage(img,x,y,w,h,0,0,c.width,c.height);
        return c.toDataURL('image/jpeg',quality);
      }
      return {
        hero:jpeg(scene,0,0,scene.width,scene.height,960/scene.width,.91),
        seller0:jpeg(samples,160,5,342,616),
        slice:jpeg(samples,175,391,318,228),
        seller1:jpeg(samples,632,136,616,418),
        seller2:jpeg(samples,5,902,615,236),
        seller3:jpeg(samples,634,635,608,608,.24,.33),
      };
    },await asset('home'),await asset('seller'));
    data.hero=extra.hero;
    delete extra.hero;
    Object.assign(data.photos,extra);
    const plugin = {
      name: 'motion-review-fixtures', enforce: 'pre',
      transform(code, file) {
        const path = file.replaceAll('\\','/');
        if (path.endsWith('/src/app/AuthBootstrap.jsx')) {
          return "import {useAuthStore} from '../stores/auth.js';useAuthStore.getState().setSession({userId:'sample',email:'review@example.invalid'});export default function AuthBootstrap(){return null}";
        }
        if (!path.endsWith('/src/services/index.js')) return;
        const adapter = `
          const { catalog, shops, saved } = ${JSON.stringify(listingData())};
          const impl = {
            ...await import('./mock/index.js'),
            getMe: async () => ({id:'sample',email:'review@example.invalid',fullName:'Ananya Rao',role:'seller',homeLocality:'Bandra West'}),
            searchProducts: async ({category,availableToday,offset=0,limit=20}) => catalog.filter(p => (!category || p.categorySlug===category) && (!availableToday || p.availableToday)).slice(offset,offset+limit),
            searchBusinesses: async ({category,offset=0,limit=20}) => shops.filter(p => !category || p.categorySlug===category).slice(offset,offset+limit),
            getProductById: async id => {const p=catalog.find(p=>p.id===id);return {...p,business:shops.find(s=>s.id===p.businessId)}},
            getBusinessBySlug: async slug => shops.find(s=>s.slug===slug),
            getSavedIds: async () => ({productIds:saved.map(i=>'p'+i),businessIds:['b0','b1']}),
            listSavedProducts: async () => saved.map(i=>catalog[i]),listSavedBusinesses: async ()=>shops.slice(0,2),
            getUnreadCounts: async () => ({notifications:0,enquiries:2}),
            getMyBusiness: async () => location.pathname.startsWith('/seller') ? shops[0] : shops[1],
            getMyStats: async () => ({contacts7d:12,contacts30d:42,whatsapp30d:26,calls30d:16,saves:38,openEnquiries:2,rating:4.9,reviewCount:86}),
            listMyProducts: async () => shops[0].products, findMyThread: async () => null, trackView:async()=>{},
          };`;
        return code.replace(/const impl = [^;]+;/, () => adapter);
      },
    };
    await build({ mode:'mock', envDir:false, logLevel:'error', plugins:[plugin], build:{outDir:scratch}, define:{'import.meta.env.VITE_DATA_SOURCE':'"mock"'} });
    await mkdir(join(scratch,'photo'));
    for (const [id,url] of Object.entries(data.photos)) await writeFile(join(scratch,'photo', id + '.jpg'), Buffer.from(url.split(',')[1],'base64'));
    server = await preview({mode:'mock', envDir:false, logLevel:'error', build:{outDir:scratch},preview:{host:'127.0.0.1',port:0}});
    const url = 'http://127.0.0.1:' + server.httpServer.address().port;
    await page.setRequestInterception(true);
    page.on('request', r => r.url().startsWith(url + '/') || r.url().startsWith('data:') ? r.continue() : r.abort());
    page.on('pageerror', e => process.stdout.write('Reference error ' + e.message.slice(0,150) + '\n'));
    const paths = ['/','/search?tab=products','/category/desserts','/p/p0','/b/shop-0','/saved','/profile','/seller'];
    const expected = ['Strawberry cloud','Strawberry cloud','Strawberry cloud','Strawberry cloud','Strawberry cloud','Daisy crochet','Ananya Rao','Crumb & Co.'];
    for (const width of [390,1440]) {
      await page.setViewport({width,height:width===390?844:960});
      for (const [i,path] of paths.entries()) {
        await page.goto(url+path);
        await page.waitForFunction(t => document.body.innerText.includes(t),{timeout:3500},expected[i]).catch(()=>{});
        await page.evaluate(async()=>{ await document.fonts.ready; await Promise.all([...document.images].map(img=>{img.loading='eager';return img.decode().catch(()=>{});})); });
        await new Promise(done => setTimeout(done,160));
        const key = screens[i]+'-'+width;
        const body = await page.evaluate(()=>document.body.innerText);
        process.stdout.write('Reference '+key+' '+body.replaceAll('\n',' ').slice(0,120)+'\n');
        const photo = await page.screenshot({type:'jpeg',quality:87,encoding:'base64'});
        data.references[key] = 'data:image/jpeg;base64,'+photo;
        await mkdir(join(folder,'Current'),{recursive:true});
        await writeFile(join(folder,'Current',key+'.jpg'),Buffer.from(photo,'base64'));
        if (!body.includes(expected[i])) throw Error('Missing sample data in '+key);
      }
    }
    const file = join(folder,'Tibu-Motion-Lab.html');
    const html = await readFile(file,'utf8');
    await writeFile(file,html.replace(/<script id="tibu-(?:sheet|hero)"[^>]*>[^<]*<\/script>/g,'').replace('<body>',()=>'<body><script type="application/json" id="tibu-review">'+JSON.stringify(data)+'</script>'));
  } finally {
    await page.close();
    if (server) await server.close();
    await rm(scratch,{recursive:true,force:true});
  }
}
