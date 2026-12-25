import { useState } from 'react';

export default function DrawCheckmark() {
  const [sent, set] = useState(false);
  return <button className="lab-primary" onClick={() => set(!sent)}>
    {sent && <span className="lab-check" aria-hidden="true"/>}{sent ? 'Sent' : 'Send message'}
  </button>;
}
