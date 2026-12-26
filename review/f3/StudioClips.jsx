import { useState } from 'react';
import { Play, Pause } from 'lucide-react';
import Photo from './Photo';

export default function StudioClips({list}) {
  const [active,set] = useState(null);
  return <section><p>Silent photo stories · review samples</p><div className="f3-clips">
    {list.map((item,i)=><button key={item.id} aria-pressed={active===i} aria-label={(active===i?'Pause ':'Play ')+item.name}
      onClick={()=>set(active===i?null:i)}>
      <Photo item={item}/><span>{active===i?<Pause/>:<Play/>}{item.name}</span>
    </button>)}
  </div></section>;
}
