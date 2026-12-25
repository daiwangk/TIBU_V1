import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { products } from '../examples';
import { reorder } from '../motion';

export default function DragLift({ scenario, quiet, gallery: Gallery, removal: Removal }) {
  const [rows, set] = useState(products.slice(0, 3));
  const [lift, pick] = useState(null);
  const [message, announce] = useState('');
  const list = useRef(null);
  function move(from, to) {
    if (to >= 0 && to < rows.length && from !== to) {
      set(reorder(rows, from, to));
      announce(rows[from].kind + ' moved to position ' + (to + 1));
    }
    pick(null);
  }
  return <div className="lab-stack">
    {scenario && <Gallery items={rows}/>}
    <p>Drag a handle or use the arrows to reorder.</p>
    <div ref={list}>{rows.map((p, i) =>
      <div key={p.id} className="lab-between lab-order" data-lift={lift === i}>
        <span className="lab-grip" onPointerDown={e => {
          if (e.button !== 0 || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(i);
        }} onPointerCancel={() => pick(null)} onPointerUp={e => {
          if (lift !== i) return;
          const target = Array.from(list.current.children).findIndex(el => {
            const rect = el.getBoundingClientRect();
            return e.clientY >= rect.top && e.clientY <= rect.bottom && e.clientX >= rect.left && e.clientX <= rect.right;
          });
          move(i, target);
        }}><GripVertical/><img src={p.photo} alt={p.kind}/></span>
        <div className="lab-row">
          <button aria-label={'Move ' + p.kind + ' up'} disabled={!i} onClick={() => move(i, i - 1)}><ArrowUp/></button>
          <button aria-label={'Move ' + p.kind + ' down'} disabled={i === rows.length - 1} onClick={() => move(i, i + 1)}><ArrowDown/></button>
        </div>
      </div>)}</div>
    <span role="status">{message}</span>
    {scenario && <Removal quiet={quiet} photos={rows} update={set}/>}
  </div>;
}
