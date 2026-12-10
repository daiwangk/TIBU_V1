import { formatPrice } from './format';

export const PRICE_BANDS = [
  ['0-500', 'Up to ₹500'],
  ['500-1000', '₹500–₹1,000'],
  ['1000-', '₹1,000 and up'],
];

/** Parse inclusive whole-rupee bounds. Put the smaller value first for reversed links. */
export function parsePriceRange(value) {
  const match = /^(\d{1,7})?-(\d{1,7})?$/.exec(value);
  if (!match || (!match[1] && !match[2])) return {};
  let minPrice = match[1] ? Number(match[1]) : undefined;
  let maxPrice = match[2] ? Number(match[2]) : undefined;
  if (minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  const price = `${minPrice ?? ''}-${maxPrice ?? ''}`;
  return { price, minPrice, maxPrice };
}

export function priceRangeLabel(value) {
  const preset = PRICE_BANDS.find(([range]) => range === value);
  if (preset) return preset[1];
  const { minPrice, maxPrice } = parsePriceRange(value);
  if (minPrice == null) return `Up to ${formatPrice(maxPrice)}`;
  if (maxPrice == null) return `${formatPrice(minPrice)} and up`;
  return `${formatPrice(minPrice)}–${formatPrice(maxPrice)}`;
}
