import {useRef,useState} from 'react';
import {RefreshCw} from 'lucide-react';
import {animate} from './motion33';

export default function Pull({children}){
  const pulled=useRef(false);
  const start=useRef(null), box=useRef(null),busy=useRef(false);
  const [label,set]=useState('Pull here to refresh');
  async function refresh(){
    if(busy.current)return;
    busy.current=true;set('Checking photos…');
    try {
      await Promise.all([...box.current.parentElement.querySelectorAll('img')].filter(i=>i.complete).map(i=>i.decode()));
      if(!box.current)return;
      set('Local photos checked');
      animate(box.current.querySelector('svg'),[{transform:'rotate(-120deg)'},{transform:'none'}]);
    } catch {set('Couldn’t read photos · Retry');} finally {busy.current=false;}
  }
  return <div className="s-pull" ref={box}>
    <button type="button" onPointerDown={e=>{
      pulled.current=false;start.current={y:e.clientY,x:e.clientX};e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerMove={e=>{
      if(!start.current)return;
      const dy=e.clientY-start.current.y;
      if(Math.abs(e.clientX-start.current.x)>30){start.current=null;set('Pull here to refresh');return;}
      set(dy>48?'Release to refresh':'Pull here to refresh');
    }} onPointerCancel={()=>{start.current=null;set('Pull here to refresh');}}
    onPointerUp={e=>{if(start.current&&e.clientY-start.current.y>48){pulled.current=true;refresh();}else set('Pull here to refresh');start.current=null;}}
    onClick={e=>{if(!e.detail||!pulled.current)refresh();pulled.current=false;}}>
      <RefreshCw/><span role="status">{label}</span>
    </button>{children}
  </div>;
}
