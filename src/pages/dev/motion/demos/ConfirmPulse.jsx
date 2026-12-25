import { useState } from 'react';

export default function ConfirmPulse() {
  const [active, set] = useState(false);
  return <button className="lab-primary" onClick={() => set(!active)}>
    <span key={String(active)} className="lab-pulse">{active ? 'Changes saved' : 'Save changes'}</span>
  </button>;
}
