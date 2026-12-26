import { ArrowRight, ChevronDown, MapPin, SlidersHorizontal, ArrowUpDown, LayoutGrid, List } from 'lucide-react';
import { formatPrice } from '../../../../lib/format';
import { taglines } from '../../../category/taglines';
import { items, makers, categories, labels, defaultFilters, search } from './catalog';
import { art, market } from './media';
import { hero } from './media';
import Photo from './Photo';
import Listings from './Listings';
import Tabs from './Tabs';
import Feedback from './Feedback';

export default function Discovery({ui}) {
  const {nav:{page,q,filters,category,tab,rows},patch,go,open,area,saved,shops}=ui;
  const home=page===0, savedPage=page===5, cat=page===2;
  const {radius=0,kind=""}=ui.nav;
  const list=savedPage ? saved.map(i=>items[i]) : search(items,q,cat ? {...filters,category} : filters)
    .filter(p=>(!radius||1+p.maker%8<=radius)&&(!kind||p.name.endsWith(kind)));
  const businesses=savedPage ? shops.map(i=>makers[i]) : [...new Set(list.map(p=>makers[p.maker]))];
  const count=tab ? businesses.length : list.length;
  const results=<Listings {...{ui,list,businesses}}/>;
  const filter=data=>patch({filters:{...filters,...data}});
  if (home) return <>
    <section className="u-hero">
      <div><h1>Find your local favourites</h1>
        <p>Discover small shops and makers near you.</p>
        <button onClick={()=>go(1)}>Browse products<ArrowRight/></button></div>
      <button className="u-feature" aria-label="Shop by category" onClick={()=>open('Shop by category')}>
        <img src={hero} alt="A painted mug, handmade chocolates and a block-printed scarf" width="960" height="960" fetchPriority="high"/>
      </button>
    </section>
    <section><div className="u-between"><h2>Shop by category</h2>
      <button className="u-link" onClick={()=>open('Shop by category')}>See all<ArrowRight/></button></div>
      <div className="u-categories">{labels.map((name,i)=><button key={name} onClick={()=>go(2,{category:i})}>
        <img src={art[i]} alt=""/>{name}</button>)}</div>
    </section>
    <section className="u-latest"><div className="u-between"><h2>New products</h2>
      <button className="u-link" onClick={()=>go(1)}>See all<ArrowRight/></button></div>
      <Listings ui={ui} list={items.slice(0,4)}/></section>
    <section className="u-near"><svg viewBox="16 15 278 211" aria-hidden="true"><use href={market} width="320" height="240"/></svg>
      <div><h2>Near you?</h2><button className="u-link" onClick={()=>open('Use my location')}>Use my location</button><button className="u-link" onClick={()=>open('Choose area')}><MapPin/>{area==='Set location'?'Choose area':area}<ArrowRight/></button></div>
      <button className="u-secondary" onClick={()=>go(1,{filters:{...defaultFilters,today:true}})}>Available today</button>
    </section>
    {area!=='Set location' && <section className="f31-shops"><h2>Nearby businesses</h2><Listings ui={ui} businesses={makers.filter(m=>m.area===area)} stores/></section>}
    <section className="f31-shops"><div className="u-between"><h2>New businesses</h2><button className="u-link" onClick={()=>go(1,{tab:1})}>See all<ArrowRight/></button></div>
      <Listings ui={ui} businesses={makers.filter(m=>m.area!==area).slice(0,3)} stores/></section>
    <section className="f31-promo"><div className="u-between"><h2>Available today</h2><button className="u-link" onClick={()=>go(1,{filters:{...defaultFilters,today:true}})}>See all<ArrowRight/></button></div><p>Explore local finds ready today.</p></section>
    {area!=='Set location' && <section><h2>Near you</h2><Listings ui={ui} list={items.filter(p=>makers[p.maker].area===area)}/></section>}
  </>;
  return <>
    {cat && <div className="f3-category"><button className="u-category" onClick={()=>open('Shop by category')}>
      <img src={art[category]} alt=""/><span><strong>{labels[category]}</strong>{taglines[categories[category]]}</span><ChevronDown/></button>
      <div className="u-find"><input type="search" aria-label="Search category" value={q} placeholder={'Search '+labels[category]} onChange={e=>patch({q:e.target.value})}/>
        <button aria-label="Category filters" onClick={()=>open('Filters')}><SlidersHorizontal/></button></div>
      <div className="u-categories">{labels.map((label,i)=><button key={label} aria-pressed={category===i}
        onClick={e=>{
          const el=e.currentTarget,rail=el.parentElement;
          rail.scrollTo({left:rail.scrollLeft+el.getBoundingClientRect().left-rail.getBoundingClientRect().left-(rail.clientWidth-el.offsetWidth)/2,behavior:ui.quiet?'instant':'smooth'});
          patch({category:i,q:'',kind:''});
        }}><span className="tile32"><img src={art[i]} alt=""/></span>{label}</button>)}</div>
      <div className="f3-banner"><div><h1>{category===0?<>Sweet <em>Discoveries</em></>:labels[category]}</h1><p>{taglines[categories[category]]}</p></div>
        <div>{items.filter(p=>p.category===category).slice(0,3).map(p=><Photo key={p.id} item={p} eager/>)}</div></div>
      <div className="f3-types">{['',...new Set(items.filter(p=>p.category===category).map(p=>p.name.split(' ').at(-1)))].map(k=>
        <button key={k} aria-pressed={kind===k} onClick={()=>patch({kind:k})}>{k||'All'}</button>)}</div>
    </div>}
    {!savedPage && <div className="f3-radius">
      {cat?<strong>Show me within</strong>:<button onClick={()=>open('Choose area')}><MapPin/>{area}<ChevronDown/></button>}
      <div>{[2,5,10,0].map(n=><button key={n} aria-pressed={radius===n} onClick={()=>patch({radius:n})}><span>{n?n+' km':'Any distance'}</span></button>)}</div>
    </div>}
    {!cat && <h1 className={savedPage?'u-wide':''}>{savedPage?'Saved':'Search'}</h1>}
    <div className="u-controls">
      <Tabs ui={ui} names={['Products','Businesses']} counts={[list.length,businesses.length]}/>
      {!cat && !savedPage && <div className="u-filters">
        <button aria-pressed={filters.today} onClick={()=>filter({today:!filters.today})}>Available today</button>
        <button onClick={()=>open('Filters')} aria-pressed={!!filters.max||filters.category!==-1}><SlidersHorizontal/>Filters</button>
        <label><ArrowUpDown/><select aria-label="Sort products" disabled={!!tab} value={filters.order} onChange={e=>filter({order:e.target.value})}>
          {['Newest','Price ↑','Price ↓'].map(s=><option key={s}>{s}</option>)}</select></label>
      </div>}
    </div>
    <div className="u-between u-summary"><strong aria-live="polite" key={count}>{savedPage?'Saved '+(tab?'businesses':'products')+' · '+count:
      count+(count===1?' result':' results')}</strong>
      {savedPage && !tab && <button aria-label={rows?'Grid view':'List view'} onClick={()=>patch({rows:!rows})}>{rows?<LayoutGrid/>:<List/>}</button>}
      {cat && <button onClick={()=>open('Filters')}>{filters.max ? 'Up to '+formatPrice(Number(filters.max)) : 'Any price'}<ChevronDown/></button>}</div>

    {count ? results : <Feedback page={page} state="Empty" go={go} retry={()=>patch({filters:defaultFilters,q:'',kind:'',radius:0})}/>}
    {cat&&!tab&&businesses.length>0&&<section className="f31-shops"><h2>Businesses</h2><Listings ui={ui} businesses={businesses} stores/></section>}
  </>;
}
