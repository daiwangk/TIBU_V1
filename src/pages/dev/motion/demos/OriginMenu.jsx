import { useId, useRef, useState } from 'react';

export default function OriginMenu() {
  const id = useId();
  const trigger = useRef(null);
  const [side, set] = useState('');
  const [choice, choose] = useState('Listing options');
  function close() { set(''); trigger.current.focus(); }
  return <div className="lab-pop" onKeyDown={e => { if (e.key === 'Escape') close(); }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) set(''); }}>
    <button ref={trigger} className="lab-primary" aria-expanded={!!side} aria-controls={id}
      onClick={e => set(side ? '' : innerHeight - e.currentTarget.getBoundingClientRect().bottom < 144 ? 'above' : 'below')}>{choice}</button>
    <div id={id} hidden={!side} data-side={side}>
      {['Copy details', 'Save for later'].map((name, i) => <button key={name}
        onClick={() => { choose(i ? 'Saved locally' : 'Cake · Bandra'); close(); }}>{i ? name : 'View details'}</button>)}
    </div>
  </div>;
}
