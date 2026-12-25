import { useState } from 'react';
import { ArrowLeft, ChevronRight, MapPin, Share2, Star, Store, Truck, Maximize2 } from 'lucide-react';
import { formatPrice } from '../../../../lib/format';
import { items, labels } from './catalog';
import { gallery } from './media';
import Photo from './Photo';
import Heart from './Heart';
import Listings from './Listings';
import Navigation from './Navigation';
import Tabs from './Tabs';

export default function Detail({ui}) {
  const {nav:{page,tab},maker,item,open,go,back}=ui;
  const [index,set]=useState(0);
  const business=page===4;
  const list=items.filter(p=>p.maker===maker.id);
  const pictures=gallery(item,ui.uploads);
  const rating=<span className="u-rating"><Star/>{maker.rating} <small>({maker.reviews})</small></span>;
  const fulfilment=<div className="u-delivery"><span><Truck/> Delivery</span><span><Store/> Pick-up</span></div>;
  const initials=<span className="u-avatar">{maker.name.split(' ').slice(0,2).map(w=>w[0]).join('')}</span>;
  return <>
    <div className="u-wide u-between"><button onClick={back}><ArrowLeft/>Back</button>
      <div className="u-flex"><Heart ui={ui} entry={business?maker:item} shop={business}/><button aria-label="Share" onClick={()=>open('Share')}><Share2/></button></div>
    </div>
    {business ? <>
      <section className="u-storehead">
        <div className="u-cover">{list.slice(0,3).map(p=><button key={p.id} aria-label={p.name} onClick={()=>go(3,{product:p.id})}><Photo item={p} index={gallery(p,ui.uploads)[0]} eager/></button>)}</div>
        <div className="u-story">
          <div className="u-between">{initials}{rating}</div>
          <h1>{maker.name}</h1><div className="u-flex"><MapPin/>{maker.area} · {labels[list[0].category]}</div>
          <p>{maker.about}</p>{fulfilment}<Navigation ui={ui} inline/>
        </div>
      </section>
      <Tabs ui={ui} names={['Products','Videos','Reviews']}/>
      {tab===0 && <Listings ui={ui} list={list} stores={false}/>}
      {tab===1 && <div className="u-panel"><h2>No videos yet</h2><button className="u-link" onClick={()=>ui.patch({tab:0})}>Browse products<ChevronRight/></button></div>}
      {tab===2 && <div className="u-panel"><h2>{maker.reviews} reviews</h2>{rating}<p>“Beautifully packed and ready when promised.”</p><small>Ananya Rao</small></div>}
    </> : <>
      <section className="u-product">
        <div className="u-gallery">
          <button data-hero="" aria-label="View full photo" onClick={()=>open('Photos',index)}><Photo item={item} index={pictures[index]} eager/><span><Maximize2/></span></button>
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
