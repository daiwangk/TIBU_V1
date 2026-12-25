import { ArrowRight, ChevronDown, MapPin, SlidersHorizontal, ArrowUpDown, LayoutGrid, List } from 'lucide-react';
import { formatPrice } from '../../../../lib/format';
import { taglines } from '../../../category/taglines';
import { items, makers, categories, labels, defaultFilters, search } from './catalog';
import { art, market } from './media';
import { hero } from './media';
import Listings from './Listings';
import Tabs from './Tabs';
import Feedback from './Feedback';

export default function Discovery({ui}) {
  const {nav:{page,q,filters,category,tab,rows},patch,go,open,area,saved,shops}=ui;
  const home=page===0, savedPage=page===5, cat=page===2;
  const list=savedPage ? saved.map(i=>items[i]) : search(items,q,cat ? {...filters,category} : filters);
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
    <section><div className="u-between"><h2>New businesses</h2><button className="u-link" onClick={()=>go(1,{tab:1})}>See all<ArrowRight/></button></div>
      <Listings ui={ui} businesses={makers.slice(0,3)} stores/></section>
    {area!=='Set location' && <section><h2>Near you</h2><Listings ui={ui} list={items.filter(p=>makers[p.maker].area===area)}/></section>}
  </>;
  return <>
    {cat && <div className="u-cats"><button className="u-category" onClick={()=>open('Shop by category')}>
      <img src={art[category]} alt=""/><span><strong>{labels[category]}</strong>{taglines[categories[category]]}</span><ChevronDown/></button>
      <div className="u-wide">{labels.map((label,i)=><button key={i} aria-pressed={category===i} onClick={()=>go(2,{category:i})}>
        <img src={art[i]} alt=""/>{label}</button>)}</div></div>}
    {!cat && <h1 className={savedPage?'u-wide':''}>{savedPage?'Saved':'Search'}</h1>}
    <div className="u-controls">
      <Tabs ui={ui} names={['Products','Businesses']} counts={[list.length,businesses.length]}/>
      {!savedPage && <div className="u-filters">
        <button aria-pressed={filters.today} onClick={()=>filter({today:!filters.today})}>Available today</button>
        <button onClick={()=>open('Filters')} aria-pressed={!!filters.max||filters.category!==-1}><SlidersHorizontal/>Filters</button>
        <label><ArrowUpDown/><select aria-label="Sort products" disabled={!!tab} value={filters.order} onChange={e=>filter({order:e.target.value})}>
          {['Newest','Price ↑','Price ↓'].map(s=><option key={s}>{s}</option>)}</select></label>
      </div>}
    </div>
    <div className="u-between u-summary"><strong aria-live="polite">{savedPage?'Saved '+(tab?'businesses':'products')+' · '+count:
      count+(count===1?' result':' results')}</strong>
      {savedPage && !tab && <button aria-label={rows?'Grid view':'List view'} onClick={()=>patch({rows:!rows})}>{rows?<LayoutGrid/>:<List/>}</button>}
      {!cat && !savedPage && <button className="u-small" onClick={()=>open('Choose area')}><MapPin/>{area}<ChevronDown/></button>}
      {cat && <button onClick={()=>open('Filters')}>{filters.max ? 'Up to '+formatPrice(Number(filters.max)) : 'Any price'}<ChevronDown/></button>}</div>
    {count ? results : <Feedback page={page} state="Empty" go={go} retry={()=>patch({filters:defaultFilters,q:''})}/>}
  </>;
}
