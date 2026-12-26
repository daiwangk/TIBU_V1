import {useLayoutEffect,useRef} from 'react';
import mark from '../../../../assets/logo.png?inline';
import {animate,quiet} from './motion33';

export default function Mark(){
  const ref=useRef(null);
  useLayoutEffect(()=>{
    const node=ref.current;
    if(quiet(node))return;
    const curve=node.querySelector('path');
    const length=curve.getTotalLength();
    const frames=Array.from({length:42},(_,i)=>{
      const p=curve.getPointAtLength(length*i/41);
      return {transform:'translate('+p.x+'px,'+p.y+'px) scale('+(1-i/47)+')',opacity:i===41?0:1};
    });
    const anims=[animate(node.querySelector('circle'),frames,300),
      ...[...node.querySelectorAll('.s-half')].map((el,i)=>animate(el,[{opacity:.35,transform:'translateY('+(i?5:-5)+'px)'},{opacity:1,transform:'none'}],200)),
      animate(node.querySelector('b'),[{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],300)];
    return ()=>anims.forEach(a=>a?.cancel());
  },[]);
  return <span className="s-mark" ref={ref}>
    <span className="f31-symbol"><span className="s-half"><img src={mark} alt=""/></span><span className="s-half"><img src={mark} alt=""/></span>
      <svg aria-hidden="true" viewBox="0 0 654 654">
        <path fill="none" d="M210 642 C110 480 490 460 460 376 S10 266 380 202"/>
        <circle r="29" fill="#9ac6ad" opacity="0"/>
      </svg>
    </span><b>TIBU</b>
  </span>;
}
