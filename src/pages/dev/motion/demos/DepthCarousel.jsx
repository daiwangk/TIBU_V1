import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { products } from '../examples';

export default function DepthCarousel({ items = products }) {
  const [index, set] = useState(0);
  const i = Math.min(index, items.length - 1);
  if (!items.length) return <p>Add a photo to see it here.</p>;
  return <div className="lab-stack" role="group" aria-label="Photo carousel"
    onKeyDown={e => {
      if (e.key === 'ArrowLeft' && i > 0) set(i - 1);
      if (e.key === 'ArrowRight' && i < items.length - 1) set(i + 1);
    }}>
    <div className="lab-depth">{items.map((p, n) => <img key={p.id} data-place={Math.sign(n - i)}
      hidden={Math.abs(n - i) > 1} src={p.photo} alt="" />)}</div>
    <div className="lab-between">
      <button aria-label="Previous photo" disabled={!i} onClick={() => set(i - 1)}><ChevronLeft/></button>
      <span aria-live="polite">{items[i].kind} · {i + 1}/{items.length}</span>
      <button aria-label="Next photo" disabled={i === items.length - 1} onClick={() => set(i + 1)}><ChevronRight/></button>
    </div>
  </div>;
}
