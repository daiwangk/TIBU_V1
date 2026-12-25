/** Synthetic listings shared with the temporary reference build. */
export const screens = ['Home','Search','Category','Product','Storefront','Saved','Profile','Seller'];
export const categories = ['desserts','handmade','crochet','jewellery','fashion','gifts'];
export const labels = ['Desserts','Handmade','Crochet','Jewellery','Fashion','Gifts'];
export const makers = [
  ['Crumb & Co.', 'Bandra West', 'Small-batch cakes and celebrations, baked to order in our Bandra kitchen.', 4.9, 86],
  ['Loop & Purl', 'Khar West', 'Crochet accessories made slowly, one stitch at a time.', 4.8, 42],
  ['Studio Mogra', 'Santacruz', 'Small runs of jewellery inspired by the colours of Mumbai.', 4.9, 57],
  ['Afterglow', 'Bandra East', 'Candles poured by hand in small batches.', 4.7, 31],
  ['Clay & Leaf', 'Khar West', 'Wheel-thrown ceramics painted by hand.', 4.8, 23],
  ['Aara Studio', 'Bandra West', 'Hand-finished cotton separates for everyday wear.', 4.9, 64],
  ['Ribbon Room', 'Khar West', 'Personalised gifts, assembled and wrapped by hand.', 4.8, 29],
].map(([name, area, about, rating, reviews], id) => ({ id, name, area, about, rating, reviews }));
export const items = [
  ['Strawberry cloud cake',1250,0,0,'cakes',true,'Soft vanilla sponge, fresh strawberries and whipped cream. Made in small batches with seasonal fruit.','500 g · Serves 4–6'],
  ['Daisy crochet tote',1650,1,2,7,false,'Soft cotton with raised daisies, worked by hand and finished with sturdy handles.','30 × 25 cm'],
  ['Hammered gold hoops',890,2,3,6,true,'Lightweight gold-tone earrings with a hammered finish.','One pair · 24 mm'],
  ['Amber candle duo',650,3,1,'candles',true,'Hand-poured soy candles with notes of vanilla and warm amber.','2 × 120 g'],
  ['Dark chocolate cake',1450,0,0,0,false,'Layers of chocolate sponge with silky dark chocolate ganache.','600 g · Serves 6'],
  ['Botanical stoneware mug',720,4,1,3,true,'Speckled stoneware with a hand-painted sprig of green.','300 ml'],
  ['Embroidered cotton kurta',2190,5,4,4,false,'Soft ivory cotton with delicate plum embroidery at the neckline.','Sizes S to XL'],
  ['Rose pistachio cupcakes',780,0,0,1,true,'Pistachio sponge topped with rose buttercream and crushed nuts.','Box of 6'],
  ['Crochet rose pouch',890,1,2,'crochet',true,'Cotton drawstring pouch with a hand-stitched flower.','16 × 18 cm'],
  ['Wildflower gift box',1100,6,5,5,false,'Choose a note and a ribbon for a hand-wrapped gift.','One box'],
  ['Sea salt brownies',520,0,0,2,true,'Fudgy chocolate brownies finished with flakes of sea salt.','Box of 4'],
  ['The lilac set',1480,2,3,'jewellery',false,'Delicate lilac beads and antique gold-tone details.','Necklace and earrings'],
].map(([name,price,maker,category,photo,today,copy,size],id) => ({id,name,price,maker,category,photo,today,copy,size}));
export const initialSaved = [1, 3, 4, 5, 9, 11];
export const inCategory = (p, c) => c === -1 || p.category === c || (c === 1 && p.category === 2);
export const defaultFilters = { category: -1, today: false, max: '', order: 'Newest' };
export function search(list, q, filters) {
  const results = list.filter(p => {
    const shop = makers[p.maker];
    return (filters.max === '' || p.price <= Number(filters.max)) && (!filters.today || p.today)
      && inCategory(p, filters.category) && [p.name,shop.name,shop.area,labels[p.category]].join(' ').toLowerCase().includes(q.trim().toLowerCase());
  });
  if (filters.order === 'Price ↑') results.sort((a,b) => a.price - b.price);
  if (filters.order === 'Price ↓') results.sort((a,b) => b.price - a.price);
  return results;
}
