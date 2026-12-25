import { useEffect, useRef, useState } from 'react';

export default function HoldConfirm({ quiet }) {
  const frame = useRef(0);
  const bounds = useRef(null);
  const dialog = useRef(null);
  const [progress, set] = useState(0);
  const [done, confirm] = useState(false);
  function cancel() {
    cancelAnimationFrame(frame.current);
    set(0);
  }
  function start(e) {
    if (!e.isPrimary || e.button !== 0) return;
    bounds.current = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    const startTime = performance.now();
    function tick(time) {
      const value = Math.min(1, Math.max(0, (time - startTime) / 900));
      set(value);
      if (value >= 1) confirm(true);
      else frame.current = requestAnimationFrame(tick);
    }
    frame.current = requestAnimationFrame(tick);
  }
  useEffect(() => {
    window.addEventListener('blur', cancel);
    return () => { cancelAnimationFrame(frame.current); window.removeEventListener('blur', cancel); };
  }, []);
  return done ? <button onClick={() => { cancel(); confirm(false); }}>Draft removed · Undo</button> :
    <div className="lab-stack">
      <button className="lab-primary" onPointerDown={start} onPointerUp={cancel}
        onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const r = bounds.current;
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cancel();
        }} onPointerCancel={cancel}
        onLostPointerCapture={cancel} onKeyDown={e => { if (e.key === 'Escape') cancel(); }}
        onClick={e => { if (e.detail === 0) dialog.current.showModal(); }}>Hold to remove</button>
      {!quiet && <progress aria-label="Hold duration" value={progress} max={1}/>}
      <button onClick={() => dialog.current.showModal()}>Confirm another way</button>
      <dialog ref={dialog} aria-label="Remove draft"><p>Remove this draft?</p>
        <button onClick={() => dialog.current.close()}>Cancel</button>
        <button onClick={() => { dialog.current.close(); confirm(true); }}>Remove</button>
      </dialog>
    </div>;
}
