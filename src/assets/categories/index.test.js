import { describe, expect, it } from 'vitest';
import { homeCategories } from './index.js';

describe('Home category shortcuts', () => {
  it('promotes the actual Crochet row without showing other child categories or Home Food', () => {
    const crochet = { slug: 'crochet', parentSlug: 'handmade' };
    const rows = [
      { slug: 'food' }, { slug: 'fashion' }, { slug: 'gifts' }, crochet,
      { slug: 'desserts' }, { slug: 'handmade' }, { slug: 'jewellery' },
      { slug: 'candles', parentSlug: 'handmade' },
    ];
    const tiles = homeCategories(rows);
    expect(tiles.map(c => c.slug)).toEqual(['desserts', 'handmade', 'crochet', 'jewellery', 'fashion', 'gifts']);
    expect(tiles[2]).toBe(crochet);
  });

  it('does not synthesize inactive or missing categories', () => {
    expect(homeCategories([{ slug: 'food' }])).toEqual([]);
    expect(homeCategories([{ slug: 'handmade' }])).toEqual([{ slug: 'handmade' }]);
  });
});
