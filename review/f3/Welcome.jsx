import { useRef, useState } from 'react';

import { items } from './catalog';
import Photo from './Photo';
import mark from '../../../../assets/logo.png?inline';

const slides = [
  ['DESSERTS','Discover homegrown brands near you.',4],
  ['HANDMADE','Get in touch with businesses instantly.',1],
  ['FASHION','Grow your homegrown business with TIBU.',6],
];

export default function Welcome({finish,references}) {
  const [step, set] = useState(-1);
  const touch = useRef(null);
  const next = () => step === 2 ? finish() : set(step+1);
  const prev = () => set(Math.max(-1,step-1));
  const slide = slides[step];
  return <section className="welcome" aria-label="First visit preview"
    onKeyDown={e=>{if(e.key==='ArrowRight')next();if(e.key==='ArrowLeft')prev();if(e.key==='Escape')finish();}}
    onTouchStart={e=>{touch.current=e.touches[0];}}
    onTouchEnd={e=>{
      if(!touch.current)return;
      const dx=e.changedTouches[0].clientX-touch.current.clientX;
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-touch.current.clientY)) {
        if(dx<0)next();else prev();
      }
      touch.current=null;
    }}>

    {!slide ? <button className="f3-mark" title="Begin introduction" aria-label="Begin introduction" onClick={next}>
      <span className="f31-symbol"><img src={mark} alt=""/></span><b>TIBU</b><span>Find Homegrown Businesses<br/>Around You</span></button> :
      <div className="f3-slide" key={step}>
        <strong>{slide[0]}</strong>
        {references[step+2] ? <span className="u-photo f31-local" data-slide={step}>
          <img src={references[step+2]} alt={slide[0]+' · client photograph'}/></span> :
          <Photo item={items[slide[2]]} eager alt={items[slide[2]].name}/>}
        <div aria-live="polite"><h1>{slide[1].slice(0,-1)}</h1>
          <div className="f3-dots">{slides.map(([name],i)=><button key={name} aria-label={name}
            aria-pressed={step===i} onClick={()=>set(i)}><span/></button>)}</div>
          <button className="u-primary" onClick={next}>{step===2?'Get Started':'Next'}</button>
          <button className="f31-skip" onClick={finish}>Skip</button>
        </div>
      </div>}
  </section>;
}
