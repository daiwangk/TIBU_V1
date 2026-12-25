import { expect, it } from 'vitest';
import { clamp, matches, prefersLess, reorder } from './motion';
import { catalogue } from './registry';
import { products } from './examples';

it('keeps system reduction authoritative', () => {
  expect(prefersLess(true, false)).toBe(true);
  expect(prefersLess(false, true)).toBe(true);
  expect(prefersLess(false, false)).toBe(false);
});
it('bounds velocity and rejects invalid destinations', () => {
  expect(clamp(-12, 3)).toBe(-3);
  expect(clamp(6, 3)).toBe(3);
  const order = ['a', 'b', 'c'];
  expect(reorder(order, 0, 2)).toEqual(['b', 'c', 'a']);
  expect(reorder(order, 1, -1)).toBe(order);
  expect(order[0]).toBe('a');
});
it('combines category, availability and locality', () => {
  expect(products.filter(p => matches(p, ' BANDRA ', 'Cakes', true))).toEqual([products[0]]);
  expect(matches(products[1], '', 'All', true)).toBe(false);
});
it('lists every review with usage advice', () => {
  expect(new Set(catalogue.map(d => d.name)).size).toBe(26);
  expect(catalogue.every(d => d.note && d.decision && d.use)).toBe(true);
});
