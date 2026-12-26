import { useRef, useState } from 'react';
import { ArrowRight, ArrowLeft } from 'lucide-react';
import { items } from './catalog';
import Photo from './Photo';
import mark from '../../../../assets/logo.png?inline';

const slides = [
  ['DESSERTS','Discover homegrown brands near you.',0],
  ['HANDMADE','Get in touch with businesses instantly.',1],
  ['FASHION','Grow your homegrown business with TIBU.',6],
];

export default function Welcome({finish}) {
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
    <div className="u-between">{slide ? <button aria-label="Previous slide" onClick={prev}><ArrowLeft/></button>:<span/>}
      <button onClick={finish}>Skip</button></div>
    {!slide ? <button className="f3-mark" aria-label="Begin introduction" onClick={next}>
      <img src={mark} alt="TIBU"/><span>Explore TIBU <ArrowRight/></span></button> :
      <div className="f3-slide" key={step}>
        <Photo item={items[slide[2]]} eager alt={items[slide[2]].name}/>
        <div aria-live="polite"><strong>{slide[0]}</strong><h1>{slide[1]}</h1>
          <div className="f3-dots">{slides.map(([name],i)=><button key={name} aria-label={name}
            aria-pressed={step===i} onClick={()=>set(i)}><span/></button>)}</div>
          <button className="u-primary" onClick={next}>{step===2?'Get Started':'Next'}<ArrowRight/></button>
        </div>
      </div>}
  </section>;
}
