import { useState } from 'react';

export default function InlineExplanation() {
  const [open, set] = useState(false);
  return <button className="lab-outline" aria-expanded={open} onClick={() => set(!open)}>
    {open ? <span className="lab-in">The maker shares the exact address in chat. Close</span> : 'Why is pickup approximate?'}
  </button>;
}
