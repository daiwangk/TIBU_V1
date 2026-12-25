import { useLayoutEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { products } from '../examples';

export default function DeleteCollapse({ quiet, photos, update }) {
  const [items, set] = useState(products.slice(0, 3));
  const rows = photos ?? items;
  const change = update ?? set;
  const [previous, remember] = useState(null);
  const list = useRef(null);
  const tops = useRef(new Map());
  useLayoutEffect(() => {
    const nodes = Array.from(list.current.children);
    const next = new Map(nodes.map(el => [el.dataset.id, el.offsetTop]));
    for (const el of nodes) {
      const dy = tops.current.get(el.dataset.id) - next.get(el.dataset.id);
      if (!quiet && dy) el.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 200 });
    }
    tops.current = next;
  }, [rows, quiet]);
  return <div className="lab-stack">
    <div ref={list}>{rows.map(p => <div key={p.id} data-id={p.id} className="lab-between">
      <span>{p.kind}</span><button aria-label={'Remove ' + p.kind} onClick={() => {
        remember(rows); change(rows.filter(item => item.id !== p.id));
      }}><Trash2/></button>
    </div>)}</div>
    {previous && <button onClick={() => { change(previous); remember(null); }}>Undo removal</button>}
  </div>;
}
