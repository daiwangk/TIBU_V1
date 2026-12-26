import { useLayoutEffect, useRef } from 'react';

export default function Count({value}) {
  const node=useRef(null);
  const previous=useRef(value);
  useLayoutEffect(()=>{
    const el=node.current;
    const old=previous.current;
    previous.current=value;
    if(old===value||el.closest('[data-quiet=true]'))return;
    const dir=value>old?1:-1;
    const ghost=el.firstChild;
    ghost.textContent=old;
    const animations=[ghost,el.lastChild].map((digit,i)=>digit.animate([
      {transform:'translateY('+dir*i*100+'%)',opacity:i?0:1},
      {transform:'translateY('+dir*(i-1)*100+'%)',opacity:i?1:0}
    ],{duration:200,easing:'cubic-bezier(.2,0,0,1)'}));
    return ()=>animations.forEach(a=>a.cancel());
  },[value]);
  return <span ref={node} className="digits32"><i aria-hidden="true"/><i>{value}</i></span>;
}
