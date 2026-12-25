import { useId, useState } from 'react';
import Switch from '../../../../components/ui/Switch';

export default function SquashToggle({ scenario }) {
  const id = useId();
  const [checked, set] = useState(false);
  const [phase, update] = useState('');
  const pending = phase === 'Saving…';
  return <div className="lab-stack">
    <Switch id={id} label="Available today" checked={checked} className="lab-toggle"
      disabled={pending} onChange={value => { set(value); update(scenario ? 'Saving…' : ''); }}/>
    <span role="status">{phase || (checked ? 'Visible in today’s picks' : 'Hidden from today’s picks')}</span>
    {pending && <fieldset><legend>Preview response</legend>
      <button onClick={() => update('Updated')}>Success</button>
      <button onClick={() => { set(!checked); update('Couldn’t save. Check your connection.'); }}>Fail</button>
    </fieldset>}
    {phase.startsWith('Couldn') && <button onClick={() => { set(!checked); update('Saving…'); }}>Retry</button>}
  </div>;
}
