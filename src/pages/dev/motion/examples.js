/** Locally served photography only. These examples never load an adapter. */
export const products = [
  ['cakes', 'Strawberry cloud cake', 'Crumb & Co.', 'Bandra West', 1250, 'Cakes', 'Soft vanilla sponge, fresh strawberries and a light layer of whipped cream. Serves six.'],
  ['crochet', 'Crochet rose pouch', 'Loop & Purl', 'Khar', 890, 'Crochet', 'A cotton drawstring pouch with a hand-stitched rose. Made one at a time.'],
  ['candles', 'Amber candle duo', 'Afterglow Studio', 'Bandra East', 650, 'Candles', 'Two hand-poured soy candles with notes of vanilla and warm amber.'],
  ['jewellery', 'The lilac set', 'Nila Atelier', 'Santacruz', 1480, 'Jewellery', 'A delicate necklace and matching earrings with lilac beads and gold-tone details.'],
].map(([id, name, maker, area, price, kind, copy], i) => ({
  id, name, maker, area, price, kind, copy, today: i % 2 === 0,
  photo: '/src/services/mock/demo-media/' + id + '.jpg',
}));

export const journeys = ['Browse & save', 'Search nearby', 'Seller availability', 'Product photos', 'Send an enquiry'];
export const screens = ['Home', 'Search', 'Product detail'];
export const states = ['Populated', 'Loading', 'Empty', 'Error'];
