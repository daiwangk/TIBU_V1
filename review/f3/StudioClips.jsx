import { useEffect, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import Photo from './Photo';

export default function StudioClips({list}) {
  const [active,set] = useState(null);
  const [clip,choose]=useState('');
  useEffect(()=>()=>{if(clip) URL.revokeObjectURL(clip);},[clip]);
  return <section><label className="f3-upload">Preview a local clip<input type="file" accept="video/*" onChange={e=>{
    const file=e.target.files[0]; if(file)choose(URL.createObjectURL(file));
  }}/></label><p>Silent photo stories · review samples</p><div className="f3-clips">
    {clip && <video aria-label="Local preview clip" controls playsInline muted src={clip}/>}
    {list.map((item,i)=><button key={item.id} aria-pressed={active===i} aria-label={(active===i?'Pause ':'Play ')+item.name}
      onAnimationEnd={e=>{if(e.animationName==="f3pan")set(null);}} onClick={()=>set(active===i?null:i)}>
      <Photo item={item}/><span>{active===i?<Pause/>:<Play/>}{item.name}</span>
    </button>)}
  </div></section>;
}
