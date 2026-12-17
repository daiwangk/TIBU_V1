// Order is intentional. Crochet is an independent route even though Handmade is its parent.
export const categoryFiles = {
  desserts: 'desserts.webp',
  handmade: 'handmade.webp',
  crochet: 'crochet.webp',
  jewellery: 'jewellery.webp',
  fashion: 'fashion.webp',
  gifts: 'gifts.webp',
};

export function homeCategories(categories) {
  return Object.keys(categoryFiles).map(slug => categories.find(c => c.slug === slug)).filter(Boolean);
}
