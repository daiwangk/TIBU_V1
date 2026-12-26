import { useRef, useState } from 'react';
import { Heart as Save, MessageCircle, ArrowLeft, ChevronRight, MapPin, Share2, Star, Store, Truck, Maximize2 } from 'lucide-react';
import { formatPrice } from '../../../../lib/format';
import { items, labels } from './catalog';
import { gallery } from './media';
import Photo from './Photo';
import Heart from './Heart';
import Listings from './Listings';
import Navigation from './Navigation';
import StudioClips from './StudioClips';
import Tabs from './Tabs';

export default function Detail({ui}) {
  const {nav:{page,tab},maker,item,open,go,back}=ui;
  const [index,set]=useState(0);
  const [expanded,expand]=useState(false);
  const term=ui.nav.term||'';
  const business=page===4;
  const list=items.filter(p=>p.maker===maker.id);
  const initial=useRef(null);
  const kind=ui.nav.kind||'';
  const match=list.filter(p=>p.name.toLowerCase().includes(term.toLowerCase())&&p.name.endsWith(kind));
  const pictures=gallery(item,ui.uploads);
  const advance = direction => set(current=>Math.max(0,Math.min(pictures.length-1,current+direction)));
  const rating=<span className="u-rating"><Star/>{maker.rating} <small>({maker.reviews})</small></span>;
  const fulfilment=<div className="u-delivery"><span><Truck/> Delivery</span><span><Store/> Pick-up</span></div>;
  const initials=<span className="u-avatar">{maker.name.split(' ').filter(word=>word!=='&').slice(0,2).map(w=>w[0]).join('')}</span>;
  return <>
    <div className="u-wide u-between"><button onClick={back}><ArrowLeft/>Back</button>
      <div className="u-flex"><Heart ui={ui} entry={business?maker:item} shop={business}/><button aria-label="Share" onClick={()=>open('Share')}><Share2/></button></div>
    </div>
    {business ? <>
      <section className="u-storehead">
        <div className="u-cover">{list.slice(0,1).map(p=><button key={p.id} aria-label={p.name} onClick={()=>go(3,{product:p.id})}><Photo item={p} index={gallery(p,ui.uploads)[0]} eager/></button>)}</div>
        <div className="u-story">
          {initials}
          <div className="f31-title"><h1>{maker.name}</h1><span>{labels[list[0].category]}</span></div>
          <div className="u-flex">{rating}<MapPin/>{maker.area}</div>
          <h2>About</h2><p>{maker.about}</p>
          {expanded&&fulfilment}
          <button aria-expanded={expanded} onClick={()=>expand(!expanded)}>{expanded?'Show less':'Read more'}</button>
          <div className="f31-actions"><button onClick={()=>open('WhatsApp')}><MessageCircle/>WhatsApp</button>
            <button aria-pressed={ui.shops.includes(maker.id)} onClick={()=>ui.heart(maker.id,true)}><Save fill={ui.shops.includes(maker.id)?'currentColor':'none'}/>{ui.shops.includes(maker.id)?'Saved':'Save'}</button></div>
          <div className="f31-stats">{[[list.length,'Products'],[maker.reviews,'Reviews'],[list.filter(p=>p.today).length,'Ready today']].map(([n,label])=><span key={label}><b>{n}</b>{label}</span>)}</div>
          <Navigation ui={ui} inline/>
        </div>
      </section>
      <div className="f3-sticky"><Tabs ui={ui} names={['Products','Videos','Reviews']}/></div>
      {tab===0 && <><div className="u-find"><input type="search" aria-label="Search this shop" placeholder="Search this shop" value={term} onChange={e=>ui.patch({term:e.target.value})}/></div>
        <div className="f3-types">{['',...new Set(list.map(p=>p.name.split(' ').at(-1)))].map(k=><button key={k} aria-pressed={kind===k} onClick={()=>ui.patch({kind:k})}>{k||'All'}</button>)}</div>
        {match.length ? <Listings ui={ui} list={match} stores={false}/> :
          <button onClick={()=>ui.patch({term:'',kind:''})}>No matches · Clear search</button>}</>}
      {tab===1 && <StudioClips list={list}/>}
      {tab===2 && <div className="u-panel"><h2>{maker.reviews} reviews</h2>{rating}<p>“Beautifully packed and ready when promised.”</p><small>Ananya Rao</small></div>}
    </> : <>
      <section className="u-product">
        <div className="u-gallery">
          <button data-hero="" onTouchStart={e=>{initial.current=e.touches.length===1?e.touches[0]:null;}}
            onTouchCancel={()=>{initial.current=null;}}
            onTouchEnd={e=>{
              const from=initial.current;
              initial.current=null;
              if(!from)return;
              const dx=e.changedTouches[0].clientX-from.clientX;
              if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-from.clientY))advance(dx<0?1:-1);
            }}
            onKeyDown={e=>{if(e.key==='ArrowLeft')advance(-1);if(e.key==='ArrowRight')advance(1);}} aria-label="View full photo" onClick={()=>open('Photos',index)}><Photo key={index} item={item} index={pictures[index]} alt={item.name} eager/><span><Maximize2/></span></button>
          {pictures.length>1 && <div className="u-thumbs">{pictures.map((photo,i)=><button key={photo} aria-label={'Photo '+(i+1)}
            aria-pressed={index===i} onClick={()=>set(i)}><Photo item={item} index={photo} eager/></button>)}</div>}
        </div>
        <div className="u-info">
          <button className="u-link" onClick={()=>go(2,{category:item.category})}>{labels[item.category]}<ChevronRight/></button>
          <h1>{item.name}</h1>
          <div className="u-price"><b>{formatPrice(item.price)}</b>{item.today && <span className="u-today">Available today</span>}</div>
          <p>{item.copy}</p><strong>{item.size}</strong>
          <button className="u-by" onClick={()=>go(4,{shop:maker.id})}>{initials}<span><strong>{maker.name}</strong><small>{maker.area}</small></span>{rating}<ChevronRight/></button>
          {fulfilment}<Navigation ui={ui} inline/>
        </div>
      </section>
      {list.length>1 && <section><div className="u-between"><h2>{maker.name}</h2>
        <button className="u-link" onClick={()=>go(4,{shop:maker.id})}>See all<ChevronRight/></button></div>
        <Listings ui={ui} list={list.filter(p=>p.id!==item.id)}/></section>}
    </>}
    <button className="u-link u-report" onClick={()=>open('Report')}>Report</button>
  </>;
}
