import { useRef, useState } from 'react';

export default function SwipeActions() {
  const start = useRef(null);
  const [open, set] = useState(false);
  const [removed, remove] = useState(false);
  return removed ? <button onClick={() => remove(false)}>Removed · Undo</button> :
    <div className="lab-swipe" data-open={open}>
      <button className="lab-danger" disabled={!open} onClick={() => remove(true)}>Remove</button>
      <div onPointerDown={e => {
        if (!e.isPrimary || e.target.closest('button')) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start.current = e.clientX;
      }} onPointerCancel={() => { start.current = null; }} onPointerUp={e => {
        if (start.current !== null && Math.abs(e.clientX - start.current) > 36) set(e.clientX < start.current);
        start.current = null;
      }}>Rose pouch<button aria-expanded={open} onClick={() => set(!open)}>{open ? 'Close' : 'Actions'}</button></div>
    </div>;
}
