import {takePhoto,transfer,stopTransfer,usePress,useCompact} from './mobile';
import {useLayoutEffect,useRef,useState} from 'react';
import {Heart,Search,Check} from 'lucide-react';
import {products} from '../examples';
import {art} from './media';
import Liquid from './Liquid';
import Action from './Action';
import Pull from './Pull';
import Zoom from './Zoom';
import Mark from './Mark';
import {flight,reveal,receipt,buzz,quiet} from './motion33';
import {move} from './move';

export default function Study({n}){
  const press=usePress(),compact=useCompact();
  useLayoutEffect(()=>stopTransfer,[]);
  const [on,set]=useState(false),[index,select]=useState(0),[error,fail]=useState(false);
  const [status,announce]=useState('');
  const ref=useRef(null),dock=useRef(null),before=useRef(null);
  const p=products[index%products.length];
  const image=<img key={index} className="s-image" alt={p.name} src={p.photo} onLoad={e=>reveal(e.currentTarget)}/>;
  const next=()=>select(i=>i+1);
  useLayoutEffect(()=>{
    if(before.current&&ref.current&&!quiet(ref.current))(n===27?transfer:move)(ref.current,before.current,300);
    before.current=null;
  },[on,n]);
  if(n===1)return <button className="s-toggle" role="switch" aria-checked={on} onClick={()=>{set(!on);buzz();}}>Available today<span><i/></span></button>;
  if([6,11,36].includes(n))return <Action study={n}/>;
  if(n===9)return <button {...press} className="s-press" onClick={next}><span className="mobile-frame">{image}</span><strong>{p.name}</strong></button>;
  if(n===10||n===28)return <div className="s-stack">
    <div className="s-photo">{image}
      <button className="s-heart" aria-label="Save product" aria-pressed={on} onClick={async e=>{
        const source=e.currentTarget;
        if(error){fail(false);announce('Couldn’t save. Tap the heart to retry.');return;}
        try{await receipt();}catch{announce('Storage unavailable. Enable storage and retry.');return;}
        set(!on);announce(on?'Removed from Saved':'Saved locally');
        if(!on&&n===28)flight(source,dock.current);
        buzz();
      }}><Liquid active={on}/></button></div>
    <div className="s-row"><span role="status">{status||'Tap the heart'}</span>
      {n===28?<span ref={dock}><Heart fill={on?'currentColor':'none'}/>Saved</span>:
        <label><input type="checkbox" checked={error} onChange={e=>fail(e.target.checked)}/> Fail next</label>}</div>
  </div>;
  if(n===26)return <div className="f3-mark"><Mark/></div>;
  if(n===27)return <button className="s-shared" aria-expanded={on} onClick={()=>{
    before.current=takePhoto(ref.current);set(!on);
  }}><span className="mobile-frame" ref={ref}>{image}</span>{on?'Back to results':'View '+p.name}</button>;
  if(n===29)return <div className="s-viewer mobile-tones"><button className="s-photo" onClick={next}><span className="mobile-frame">{image}</span><strong>Next photograph</strong></button></div>;
  if(n===37)return <div className="s-viewer">
    <button className="s-photo" onClick={next}>{image}<strong>Next photograph</strong></button></div>;
  if(n===30)return <div className="s-row s-cats">{art.slice(0,3).map((url,i)=>
    <button key={url} aria-pressed={index===i} onClick={()=>{select(i);buzz();}}>
      <img width="60" height="60" src={url} alt={['Desserts','Handmade','Crochet'][i]}/></button>)}</div>;
  if(n===31)return <Pull>{image}</Pull>;
  if(n===33)return <Zoom>{image}</Zoom>;
  if(n===34)return <div className="s-stack">
    <button className="s-action" onClick={e=>{before.current=e.currentTarget.getBoundingClientRect();set(!on);}}>Apply price filter</button>
    {on&&<button className="s-chip" ref={ref} onClick={()=>set(false)}>Under ₹1,500 ×</button>}
  </div>;
  if(n===38)return <div className="s-stack">
    <button className="s-action" disabled={!navigator.vibrate} aria-pressed={on} onClick={e=>{
      const enable=!on;
      if(quiet(e.currentTarget)){announce('Reduced motion · Haptics off');return;}
      document.body.dataset.buzz=enable?'yes':'no';
      const ok=enable&&buzz();
      set(Boolean(ok));
      if(!ok)document.body.dataset.buzz='no';
      announce(!enable?'Off':ok?'Requested · Device settings determine feedback':'Request declined by device');
    }}>{navigator.vibrate?'Test light tap':'Vibration unavailable'}</button>
    <small role="status">{status||'Optional, off by default. Use the preview options for marketplace haptics.'}</small>
  </div>;
  return <div className="s-scroller" tabIndex={0} role="region" aria-label="Scroll this listing" onScroll={e=>n===35?compact(e.currentTarget,on,set):set(e.currentTarget.scrollTop>35)}>
    {n===35&&<div className="mobile-search" data-small={on}><strong>Search nearby</strong><label><Search/><input aria-label="Search" placeholder="Search nearby" onChange={e=>announce(e.target.value)}/></label></div>}
    {products.filter(i=>n===32||i.name.toLowerCase().includes(status.toLowerCase())).map(i=><div key={i.id}>
      <img className="s-image" alt="" src={i.photo}/>{i.name}</div>)}
    {n===32&&<button className="s-action" data-small={on} onClick={()=>announce('Contact preview')}>
      {status?<><Check/>Enquiry selected</>:on?'Ask seller':'Ask about this product'}</button>}
  </div>;
}
