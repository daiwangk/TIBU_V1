import Zoom from './Zoom';
import {receipt,buzz} from './motion33';
import { useLayoutEffect, useRef, useState } from 'react';
import { Check, MessageCircle, X } from 'lucide-react';
import { formatPrice } from '../../../../lib/format';
import { labels, makers, defaultFilters, items, search } from './catalog';
import { art, gallery } from './media';
import Photo from './Photo';

export default function Sheet({ui}) {
  const {modal,open,nav,patch,locate,area,user,edit,item,maker,go,toast,drafts,write,visited}=ui;
  const [filter,set]=useState(nav.filters);
  const [name,change]=useState(user);
  const [photo,choose]=useState(ui.initialPhoto);
  const [status,send]=useState('');
  const [login,allow]=useState(false);
  const dialog=useRef(null);
  useLayoutEffect(()=>{
    const node=dialog.current;
    node.showModal();
    const origin=ui.anchor.current;
    if(origin && !ui.quiet){
      const box=node.getBoundingClientRect();
      const dx=Math.max(-60,Math.min(60,origin.left+origin.width/2-box.left-box.width/2));
      const dy=origin.top<box.top+box.height/2?-24:24;
      node.animate([{opacity:.45,transform:'translate('+dx+'px,'+dy+'px) scale(.96)'},{opacity:1,transform:'none'}],{duration:200,easing:'cubic-bezier(.2,0,0,1)'});
    }
    node.querySelector('input,textarea')?.focus();
    return ()=>node.close();
  },[ui.anchor,ui.quiet]);
  function close() {open('');}
  const count=search(items,nav.q,nav.page===2?{...filter,category:nav.category}:filter).filter(p=>(!nav.radius||1+p.maker%8<=nav.radius)&&(!nav.kind||p.name.endsWith(nav.kind))).length;
  const key=modal+nav.page+maker.id+item.id;
  const draft=drafts[key]||'';
  const about=nav.page===3?item.name+' · '+formatPrice(item.price):maker.name;
  const preview=['Add a product','Edit business','Ask seller'].includes(modal);
  const ask=modal==='Ask seller';
  const signedOut=ask||modal==='WhatsApp'||modal==='Call';
  const photos=gallery(item,ui.uploads);
  const messages={
    'Notifications':'You’re all caught up.',
    'Previously connected':'Shops you contact will appear here.',
    'Notification settings':'Push notifications are unavailable in the offline preview.',
    'Help':'Browse products, use the heart to save a find, or open a shop to ask the seller a question.',
    'Videos':'No videos yet.',
    'Privacy':'The live Privacy page is outside this offline preview.',
    'Terms':'The live Terms page is outside this offline preview.',
  };
  return <dialog ref={dialog} className="u-sheet" aria-labelledby="u-title" onCancel={close}
    onClick={e=>{if(e.target===dialog.current) close();}}>
    <div><header className="u-between"><h2 id="u-title">{modal}</h2><button aria-label="Close" onClick={close}><X/></button></header>
      {modal==='Use my location' && <>
        <p>This offline preview can use a sample location in Bandra West. Your device location stays private.</p>
        <button className="u-primary" onClick={()=>{locate('Bandra West');close();}}>Use sample location</button>
        <button onClick={()=>open('Choose area')}>Choose area</button>
      </>}
      {modal==='Report' && <form onSubmit={e=>{e.preventDefault();toast('Preview only · No report sent');close();}}>
        <p>{about}</p>
        <label>Details<textarea rows="4" value={draft} onChange={e=>write({...drafts,[key]:e.target.value})}/></label>
        <p>Sample form only. Nothing is submitted.</p>
        <button className="u-primary" disabled={!draft.trim()}>Preview report</button>
      </form>}
      {modal==='Choose area' && <><button className="u-secondary" onClick={()=>open('Use my location')}>Use my location</button><div className="u-rows">{[...new Set(makers.map(m=>m.area)),'Set location'].map(a=>
        <button key={a} aria-pressed={area===a} onClick={()=>{locate(a);close();}}>{a}{area===a && <Check/>}</button>)}</div></>}
      {modal==='Shop by category' && <div className="u-choices">{labels.map((label,i)=>
        <button key={label} onClick={()=>go(2,{category:i})}><img src={art[i]} alt=""/>{label}</button>)}</div>}
      {modal==='Filters' && <form onSubmit={e=>{e.preventDefault(); ui.filterOrigin.current=e.currentTarget.querySelector(".u-primary").getBoundingClientRect();patch({filters:filter});close();}}>
        <label>Maximum price (₹)<input type="number" min="0" inputMode="numeric" placeholder="Any price" value={filter.max}
          onChange={e=>set({...filter,max:e.target.value})}/></label>
        {nav.page===1 && <label>Category<select value={filter.category} onChange={e=>set({...filter,category:Number(e.target.value)})}>
          <option value="-1">All categories</option>{labels.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>}
        {nav.page===2 && !nav.tab && <label>Sort products<select value={filter.order} onChange={e=>set({...filter,order:e.target.value})}>
          {['Newest','Price ↑','Price ↓'].map(s=><option key={s}>{s}</option>)}</select></label>}
        <button type="button" className="u-secondary" aria-pressed={filter.today} onClick={()=>set({...filter,today:!filter.today})}>
          {filter.today&&<Check/>}Available today</button>
        <div className="u-between"><button type="button" onClick={()=>set(defaultFilters)}>Clear filters</button>
          <button className="u-primary">Show {count} {count===1?'product':'products'}</button></div>
      </form>}
      {modal==='Photos' && <><Zoom key={photo}><Photo item={item} index={photos[photo]} alt={item.name} eager/></Zoom>
        {photos.length>1 && <button className="u-secondary" onClick={()=>choose(1-photo)}>Next photo · {photo+1}/{photos.length}</button>}</>}
      {modal==='Edit profile' && <form onSubmit={e=>{e.preventDefault();edit(name.trim());close();toast('Changes saved');}}>
        <label>Full name<input required value={name} maxLength={40} onChange={e=>change(e.target.value)}/></label>
        {!name.trim() && <p role="alert">Enter your name to continue.</p>}
        <button className="u-primary" disabled={!name.trim()||user===name.trim()}>Save changes</button></form>}
      {modal==='Share' && <label>Preview link<input readOnly onFocus={e=>e.target.select()} value={nav.page===3?'/p/p'+item.id:'/b/shop-'+maker.id}/></label>}
      {signedOut && !login ? <>
        <p>{about}</p><p>Contacting a seller requires login. This preview uses a sample account.</p>
        <button className="u-primary" onClick={()=>allow(true)}>Continue in preview</button></> :
        preview ? <form onSubmit={e=>{e.preventDefault();if(ask&&ui.present){
            if(status==='waiting')return;
            send('waiting');
            receipt().then(()=>{
              if(!dialog.current?.open)return;
              close();write({...drafts,[key]:''});toast('Enquiry checked · Offline only');buzz();
            },()=>send('error'));
          }
          else if(ask)send('waiting');else{close();toast('Draft saved');}}}>
          <label>{ask?about:modal==='Edit business'?'Business description':'Product name'}
            <textarea rows="4" placeholder={ask?'Ask about availability or pick-up…':''} value={draft} disabled={status==='waiting'}
              onChange={e=>write({...drafts,[key]:e.target.value})}/></label>
          <p>Offline preview · Nothing will be sent or published.</p>
          {status==='error' && <p role="alert">Couldn’t complete the check. Your message is still here.</p>}
          <button className="u-primary" type="submit" data-pending={status==='waiting'} aria-busy={status==='waiting'} disabled={!draft.trim()||status==='waiting'}>
            {ask ? status==='error'?'Try again':status==='waiting'?'Sending…':'Send enquiry':'Save draft'}</button>
          {status==='waiting' && !ui.present && <div className="u-between">
            <button type="button" onClick={()=>send('error')}>Simulate failure</button>
            <button type="button" onClick={()=>{close();write({...drafts,[key]:''});toast('Enquiry complete · Preview');}}>Simulate success</button></div>}
        </form> : signedOut && <><h2>{maker.name}</h2><p>{about}</p>
          <p>Preview only. No contact details are revealed and {modal} will stay closed.</p></>}
      {modal==='Messages' && <div className="u-rows">{makers.slice(0,2).map(m=>
        <button key={m.id} onClick={()=>go(4,{shop:m.id})}><MessageCircle/>{m.name}</button>)}</div>}
      {modal==='Recently viewed' && (visited.length ? <div className="u-rows">{visited.map(i=>
        <button key={i} onClick={()=>go(3,{product:i})}><Photo item={items[i]}/>{items[i].name}</button>)}</div>:<p>Products you open will appear here.</p>)}
      {messages[modal] && <p>{messages[modal]}</p>}
    </div>
  </dialog>;
}
