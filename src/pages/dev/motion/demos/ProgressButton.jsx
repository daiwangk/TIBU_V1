import { useRef, useState } from 'react';
import { products } from '../examples';

export default function ProgressButton() {
  const [count, set] = useState(null);
  const busy = useRef(false);
  const pending = count !== null && count >= 0 && count < products.length;
  async function check() {
    if (busy.current) return;
    busy.current = true;
    set(0);
    try {
      for (const [index, product] of products.entries()) {
        const image = new Image();
        image.src = product.photo;
        await image.decode();
        set(index + 1);
      }
    } catch { set(-1); } finally { busy.current = false; }
  }
  return <div className="lab-stack">
    <button className="lab-primary" disabled={pending} onClick={check}>
      {pending ? <progress aria-label="Photos checked" value={count} max={products.length}/> : count === null ? 'Check photos' : 'Check again'}
    </button>
    <span role="status">{count === -1 ? 'Check the photo files and retry.' : count !== null && count + ' of 4 photos checked'}</span>
  </div>;
}
