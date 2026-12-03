import { describe, expect, it } from 'vitest';
import { parsePriceRange } from './priceRange';

describe('parsePriceRange', () => {
  it('sorts reversed whole-rupee bounds without dropping either endpoint', () => {
    expect(parsePriceRange('999-100')).toEqual({ price: '100-999', minPrice: 100, maxPrice: 999 });
  });

  it('keeps zero, exact prices and open ends', () => {
    expect(parsePriceRange('0-500')).toMatchObject({ minPrice: 0, maxPrice: 500 });
    expect(parsePriceRange('500-500')).toMatchObject({ minPrice: 500, maxPrice: 500 });
    expect(parsePriceRange('-500')).toMatchObject({ price: '-500', maxPrice: 500 });
    expect(parsePriceRange('1000-')).toMatchObject({ price: '1000-', minPrice: 1000 });
  });

  it.each(['-', '', '10.5-100', '12345678-9'])('ignores an unsupported range %s', (value) => {
    expect(parsePriceRange(value)).toEqual({});
  });
});
