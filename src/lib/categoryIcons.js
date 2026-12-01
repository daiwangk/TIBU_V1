import {
  CakeSlice,
  Droplets,
  Flame,
  Gem,
  Gift,
  Scissors,
  Shirt,
  Sparkles,
  Spool,
  Tag,
  CookingPot,
  Ribbon,
} from 'lucide-react';

/** @type {Record<string, import('react').ComponentType>} */
export const CATEGORY_ICONS = {
  desserts: CakeSlice,
  food: CookingPot,
  handmade: Scissors,
  crochet: Spool,
  embroidery: Ribbon,
  'resin-art': Droplets,
  candles: Flame,
  fashion: Shirt,
  'womens-fashion': Sparkles,
  'mens-fashion': Shirt,
  jewellery: Gem,
  gifts: Gift,
};

/**
 * @param {string} slug
 * @returns {import('react').ComponentType}
 */
export function getCategoryIcon(slug) {
  return CATEGORY_ICONS[slug] ?? Tag;
}
