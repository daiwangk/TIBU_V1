import { useId, useState } from 'react';
import { Check, Send } from 'lucide-react';

export default function Enquiry() {
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState('idle');
  const id = useId();
  const busy = phase === 'pending';
  const sent = phase === 'sent';
  return <form className="lab-stack" onSubmit={e => {
    e.preventDefault();
    if (busy || sent || !draft.trim()) return;
    setPhase('pending');
  }}>
    <label htmlFor={id}>Message to the maker</label>
    <textarea id={id} maxLength={2000} rows={3} disabled={busy || sent} value={draft}
      onChange={e => setDraft(e.target.value)} placeholder="Could I pick this up on Saturday?"/>
    {phase === 'error' && <p role="alert">Your message couldn’t be sent. Check your connection and try again. Your draft is still here.</p>}
    {!sent && <button className="lab-primary" disabled={busy || !draft.trim()} type="submit"><Send/>
      {busy ? 'Sending…' : phase === 'error' ? 'Try again' : 'Send enquiry'}</button>}
    {busy && <fieldset><legend>Choose a preview response</legend>
      <button type="button" onClick={() => setPhase('error')}>Connection lost</button>
      <button type="button" onClick={() => setPhase('sent')}>Delivered</button></fieldset>}
    {sent && <p role="status"><Check/> Message sent in this preview.</p>}
  </form>;
}
