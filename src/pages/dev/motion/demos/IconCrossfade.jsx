import { useState } from 'react';
import { LayoutGrid, List } from 'lucide-react';

export default function IconCrossfade() {
  const [list, set] = useState(false);
  return <button className="lab-outline" aria-pressed={list} onClick={() => set(!list)}>
    <span className="lab-cross"><List/><LayoutGrid/></span>{list ? 'List view' : 'Grid view'}</button>;
}
