import { useRef, useState } from 'react';
import { Search } from 'lucide-react';
import SearchField from '../../../../components/SearchField';

export default function ExpandableSearch() {
  const [open, set] = useState(false);
  const [q, change] = useState('');
  const trigger = useRef(null);
  return <div className="lab-stack" onKeyDown={e => { if (e.key === 'Escape') { set(false); trigger.current.focus(); } }}>
    <button ref={trigger} aria-expanded={open} onClick={() => set(!open)}><Search/>{open ? 'Close' : 'Find a maker'}</button>
    {open && <SearchField autoFocus label="Maker" value={q} className="lab-expand" onChange={e => change(e.target.value)} onClear={() => change('')}/>}
  </div>;
}
