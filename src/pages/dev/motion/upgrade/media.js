import desserts from '../../../../assets/categories/desserts.webp?inline';
import handmade from '../../../../assets/categories/handmade.webp?inline';
import crochet from '../../../../assets/categories/crochet.webp?inline';
import jewellery from '../../../../assets/categories/jewellery.webp?inline';
import fashion from '../../../../assets/categories/fashion.webp?inline';
import gifts from '../../../../assets/categories/gifts.webp?inline';

export const art = [desserts,handmade,crochet,jewellery,fashion,gifts];
export const pack = JSON.parse(document.getElementById('tibu-review')?.textContent || '{}');
export const sheetUrl = JSON.parse(document.getElementById('tibu-sheet')?.textContent || 'null') || '/src/pages/dev/motion/upgrade/assets/collection.png';
export const market = import.meta.env.DEV ? '/home-market.svg#market' : '#market';
