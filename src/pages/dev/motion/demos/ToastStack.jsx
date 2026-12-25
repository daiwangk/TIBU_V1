import { useState } from 'react';
import { X } from 'lucide-react';

export default function ToastStack() {
  const [next, increment] = useState(1);
  const [stack, set] = useState([]);
  return <div className="lab-stack">
    <button className="lab-primary" onClick={() => { set([next, ...stack].slice(0, 3)); increment(next + 1); }}>Save a find</button>
    <div className="lab-toasts" aria-live="polite" aria-relevant="additions">
      {stack.map(id => <div className="lab-in" key={id}>Saved item {id}
        <button aria-label={'Dismiss item ' + id} onClick={() => set(stack.filter(n => n !== id))}><X/></button></div>)}
    </div>
  </div>;
}
