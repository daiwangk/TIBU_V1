import {reveal} from './motion33';
import { useState } from 'react';
import { products } from '../examples';
import { pack, sheetUrl } from './media';
import ImagePlaceholder from '../../../../components/ui/ImagePlaceholder';

export default function Photo({ item, index = item.photo, alt = '', eager = false }) {
  const [failed, set] = useState(null);
  const sheet = !pack.photos && typeof index === 'number';
  const src = pack.photos?.[index] ?? (sheet ? sheetUrl
    : products.find(p => p.id === index)?.photo);
  if (!src || failed === src) return <ImagePlaceholder alt={alt}/>;
  return <span className="u-photo" data-upload={String(index).startsWith('seller')||index==='slice'} data-cell={sheet ? index : undefined}>
    <img key={index} alt={alt} src={src} loading={eager ? 'eager' : 'lazy'} decoding="async"
      onLoad={e=>reveal(e.currentTarget)}
      onError={() => set(src)} width="410" height="410"/>
  </span>;
}
