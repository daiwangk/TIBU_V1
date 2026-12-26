import {useRef,useState} from 'react';
import {Minus,Plus,RotateCcw} from 'lucide-react';
import {animate} from './motion33';

const clamp=(n,limit)=>Math.max(-limit,Math.min(limit,n));
export default function Zoom({children}){
  const photo=useRef(null), fingers=useRef(new Map()), last=useRef(null);
  const view=useRef({scale:1,x:0,y:0});
  const [level,set]=useState(1);
  function update(scale,x=0,y=0,smooth=false){
    const node=photo.current;
    scale=Math.min(4,Math.max(1,scale));
    x=clamp(x,node.clientWidth*(scale-1)/2);
    y=clamp(y,node.clientHeight*(scale-1)/2);
    view.current={scale,x,y};
    const before=getComputedStyle(node).transform;
    node.getAnimations().forEach(a=>a.cancel());
    const transform='translate('+x+'px,'+y+'px) scale('+scale+')';
    node.style.transform=transform;
    if(smooth)animate(node,[{transform:before},{transform}]);
    set(scale);
  }
  function sample(){
    const [a,b]=fingers.current.values();
    if(!a)return null;
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:{...a,d:0};
  }
  function end(e){fingers.current.delete(e.pointerId);last.current=sample();}
  function move(e){
    if(!fingers.current.has(e.pointerId))return;
    fingers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const p=sample(),old=last.current;
    last.current=p;
    if(!old)return;
    const {scale,x,y}=view.current;
    const n=Math.max(1,Math.min(4,old.d&&p.d?scale*p.d/old.d:scale));
    const rect=e.currentTarget.getBoundingClientRect();
    const project=(v,a,b,c)=>v+b-a+(1-n/scale)*(a-c-v);
    update(n,project(x,old.x,p.x,rect.left+rect.width/2),project(y,old.y,p.y,rect.top+rect.height/2));
  }
  return <div className="s-viewer">
    <div className="s-canvas" tabIndex={0} role="group" aria-label="Photo. Plus and minus zoom, arrows pan, zero resets."
      onKeyDown={e=>{
        if(e.ctrlKey||e.metaKey||e.altKey)return;
        const {scale,x,y}=view.current;
        const delta={ArrowUp:[0,35],ArrowDown:[0,-35],ArrowLeft:[35,0],ArrowRight:[-35,0]}[e.key];
        if(delta)update(scale,x+delta[0],y+delta[1]);
        else if(['+','=','-','0'].includes(e.key))update(e.key==='0'?1:scale+(e.key==='-'?-.5:.5),0,0,true);
        else return;
        e.preventDefault();
      }}
      onPointerDown={e=>{
        if(fingers.current.size>=2)return;
        fingers.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
        e.currentTarget.setPointerCapture(e.pointerId);last.current=sample();
      }} onPointerMove={move} onPointerUp={end} onLostPointerCapture={end} onPointerCancel={end}>
      <div className="u-closeup" ref={photo}>{children}</div>
    </div>
    <div className="s-row">
      <button type="button" aria-label="Zoom out" disabled={level<=1} onClick={()=>update(level-.5,0,0,true)}><Minus/></button>
      <output>{Math.round(level*100)}%</output>
      <button type="button" aria-label="Zoom in" disabled={level>=4} onClick={()=>update(level+.5,0,0,true)}><Plus/></button>
      <button type="button" aria-label="Reset photo" onClick={()=>update(1,0,0,true)}><RotateCcw/></button>
    </div>
    {!navigator.maxTouchPoints&&<small>Use the buttons or keyboard. Pinch needs a touch screen.</small>}
  </div>;
}
