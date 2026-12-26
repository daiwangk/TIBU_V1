import {usePress} from './mobile';
import { useLayoutEffect, useRef } from 'react';
import { ChevronRight, Star } from 'lucide-react';
import { formatPrice } from '../../../../lib/format';
import { makers, items } from './catalog';
import { gallery } from './media';
import { move } from './move';
import Photo from './Photo';
import Heart from './Heart';

export default function Listings({ui,list,businesses,stores=!!ui.nav.tab}) {
  const start=useRef(null);
  const press=usePress();
  const grid=useRef(null);
  const cache=useRef({});
  const {go,quiet}=ui;
  const ids=(stores ? businesses : list).map(p=>p.id).join(',');
  useLayoutEffect(()=>{
    const root=grid.current;
    const next={};
    const scroll=root.closest('.u-scroll').scrollTop;
    for (const el of root.children) {
      const key=el.dataset.card;
      const from=cache.current[key];
      el.getAnimations().forEach(a=>a.cancel());
      const {top,left,width,height}=el.getBoundingClientRect();
      next[key]={top:top+scroll,left,width,height};
      if (from && !quiet && from.width===next[key].width) move(el,{...from,top:from.top-scroll});
    }
    cache.current=next;
  },[ids,quiet]);
  return <div className={stores?'u-stores':ui.nav.rows?'u-grid u-list':'u-grid'} ref={grid} onTouchStart={e=>{
      const card=e.target.closest('article');
      if(ui.nav.page===5 && card && e.touches.length===1)start.current={card,touch:e.touches[0]};
    }} onTouchCancel={()=>{start.current=null;}} onTouchEnd={e=>{
      const drag=start.current;start.current=null;
      if(!drag)return;
      const dx=e.changedTouches[0].clientX-drag.touch.clientX;
      const dy=e.changedTouches[0].clientY-drag.touch.clientY;
      if(dx<-65&&Math.abs(dy)<Math.abs(dx)/2)drag.card.querySelector('.u-heart')?.click();
    }}>
    {stores ? businesses.map(shop=><article key={shop.id} data-card={'b'+shop.id}>
      <button className="u-business" onClick={()=>go(4,{shop:shop.id})}>
        <Photo item={items.find(p=>p.maker===shop.id)}/>
        <span><b aria-hidden="true" className="seal32" data-maker={shop.id}>{shop.name.split(' ').filter(w=>w!=='&').map(w=>w[0]).join('')}</b><strong>{shop.name}</strong><small>{shop.area}</small><span className="u-rating"><Star/>{shop.rating} ({shop.reviews})</span></span>
        <ChevronRight/></button><Heart ui={ui} entry={shop} shop/>
      </article>) : list.map((p,i)=><article key={p.id} data-card={p.id}>
        <button {...press} className="u-card" aria-label={p.name+', '+formatPrice(p.price)+', '+makers[p.maker].name+(p.today?', Available today':'')} onClick={()=>go(3,{product:p.id})}>
          <span className="u-shot"><Photo item={p} index={gallery(p,ui.uploads)[0]} eager={i<4}/>{p.today && <span className="u-today">Available today</span>}</span>
          <span className="u-meta"><strong>{p.name}</strong>
            <small>{makers[p.maker].name}{ui.nav.page===4&&<><br/>{makers[p.maker].area} · <Star size={12}/>{makers[p.maker].rating}</>}</small><b>{formatPrice(p.price)}</b></span>
        </button>
        <Heart ui={ui} entry={p}/>
      </article>)}
  </div>;
}
