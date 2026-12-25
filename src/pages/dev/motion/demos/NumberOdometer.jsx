import { useState } from 'react';

export default function NumberOdometer() {
  const [count, set] = useState(49);
  return <div className="lab-stack">
    <strong className="lab-number" aria-live="polite" aria-atomic="true">
      {String(count).split('').map((n, index) => <span key={index + '-' + n}>{n}</span>)} saves</strong>
    <button className="lab-primary" onClick={() => set(count + 1)}>Add a save</button>
  </div>;
}
