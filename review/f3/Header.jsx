import { ArrowLeft, Bell, ChevronDown, MapPin, Search, Share2, SlidersHorizontal, X } from 'lucide-react';
import Logo from '../../../../components/brand/Logo';
import Navigation from './Navigation';
import {art} from './media';
import {labels} from './catalog';
import Heart from './Heart';
import { screens } from './catalog';

export default function Header({ui,exit}) {
  const {nav:{page,q},patch,go,back,open,maker,item,area}=ui;
  const detail=page===3||page===4;
  const search=page===1;
  const location=<button className="u-location" onClick={()=>open('Choose area')}><MapPin/>{area}<ChevronDown/></button>;
  const logo=<button className="u-logo" aria-label="Tibu home" onClick={()=>go(0)}><Logo/></button>;
  const find=search ? <div className="u-find"><Search/>
    <input type="search" aria-label="Search products or shops" placeholder="Search products or shops" value={q} onChange={e=>patch({q:e.target.value})}/>
    {q && <button aria-label="Clear search" onClick={()=>patch({q:''})}><X/></button>}
    <button aria-label="Filters" onClick={()=>open('Filters')}><SlidersHorizontal/></button></div> :
    <button className="u-find" onClick={()=>go(1,{search:true})}><Search/>Search cakes, crochet, candles…</button>;
  return <header className="u-head"><div className="u-wrap">
    <div className="u-wide u-between"><div className="u-brand">{logo}{page===0 && <p className="u-tag">Discover Homegrown Businesses around you.</p>}</div>{location}{find}<Navigation ui={ui} top/><button aria-label="Notifications" onClick={()=>open('Notifications')}><Bell/></button>{exit}</div>
    <div className="u-small">
      {page===0 ? <>
        <div className="u-between">{logo}<div className="u-flex">{location}<button aria-label="Notifications" onClick={()=>open('Notifications')}><Bell/></button>{exit}</div></div>
        <p className="u-tag">Discover Homegrown Businesses around you.</p>{find}
      </> : <div className="u-flex u-local">
        <button aria-label="Back" onClick={back}><ArrowLeft/></button>
        {page===2?<div className="f31-heading"><img alt="" src={art[ui.nav.category]}/><div><b>{labels[ui.nav.category]}</b>{location}</div></div>:search ? find : <strong>{({2:'Shop by category',3:'Tibu',4:maker.name,7:'Seller home'})[page]||screens[page]}</strong>}
        
        {detail && <>{page===3&&<Heart ui={ui} entry={item}/>}<button aria-label="Share" onClick={()=>open('Share')}><Share2/></button></>}
        {page===5 && <button aria-label="Search" onClick={()=>go(1,{search:true})}><Search/></button>}
        {page===6 && <button aria-label="Notifications" onClick={()=>open('Notifications')}><Bell/></button>}
      </div>}
    </div>
  </div></header>;
}
