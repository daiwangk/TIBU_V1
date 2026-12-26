import { useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';
import Photo from './Photo';

export default function StudioClips({list,clip}) {
  const [active,set]=useState(null);
  const [failed,fail]=useState('');
  const stories=list[0]?.id===0 ? [...list,
    {...list[0],id:'slice',name:'Strawberry cake slice',photo:8},
    {...list[0],id:'baker',name:'Behind the scenes',photo:'seller0'}
  ] : list;
  const video=useRef(null);
  return <section aria-label="Studio stories"><div className="f3-clips">
    {clip && (failed===clip ? <p role="alert">This clip can’t play in this browser. Choose a compatible video in Preview options.</p> :
      <video key={clip} ref={video} aria-label="Local preview clip" controls playsInline muted preload="metadata"
        onPlay={()=>set(null)} onError={()=>fail(clip)} src={clip}/>)}
    {stories.map(item=><button key={item.id} aria-pressed={active===item.id}
      aria-label={(active===item.id?'Stop ':'Play ')+item.name+' photo story'}
      onAnimationEnd={e=>{if(e.animationName==='f3pan')set(null);}}
      onClick={()=>{video.current?.pause();set(active===item.id?null:item.id);}}>
      <Photo item={item}/><span>{active===item.id?<Pause/>:<Play/>}</span>
    </button>)}
  </div></section>;
}
