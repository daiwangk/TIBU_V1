import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Heart as HeartIcon, MapPin, Search, X, Phone, MessageCircle, Star } from 'lucide-react';
import Logo from '../../../components/brand/Logo';
import EmptyState from '../../../components/ui/EmptyState';
import ErrorState from '../../../components/ui/ErrorState';
import Skeleton from '../../../components/ui/Skeleton';
import { formatPrice } from '../../../lib/format';
import { products, screens, states } from './examples';
import { matches } from './motion';
import Selection from './Selection';
import Heart from './Heart';
import Enquiry from './Enquiry';

export default function Concepts({ start = 0, journey = false }) {
  const [screen, setScreen] = useState(start);
  const [current, setCurrent] = useState(products[0]);
  const [saved, setSaved] = useState([]);
  const [undo, setUndo] = useState(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('All');
  const [today, setToday] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [state, setState] = useState(states[0]);
  const [contact, setContact] = useState('');
  const [feature, setFeature] = useState(0);
  const [back, setBack] = useState({ screen: start, y: 0 });
  const title = useRef(null);
  const featured = products[feature];
  const filtered = products.filter(p => matches(p, query, kind, today) && (!onlySaved || saved.includes(p)));
  const home = screen === 0;
  const search = screen === 1;

  function visit(index, item, restoring = false) {
    if (index === 2 && screen !== 2) setBack({ screen, y: window.scrollY });
    if (item) setCurrent(item);
    setContact('');
    setState(states[0]);
    setScreen(index);
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true });
      window.scrollTo(0, restoring ? back.y : 0);
    });
  }

  function save(p) {
    const had = saved.includes(p);
    setSaved(had ? saved.filter(x => x !== p) : [...saved, p]);
    setUndo({ p, had });
  }

  function clear() {
    setOnlySaved(false);
    setKind('All');
    setQuery('');
    setToday(false);
    setState(states[0]);
  }

  function heart(p) {
    return <Heart saved={saved.includes(p)} toggle={() => save(p)} name={p.name}/>;
  }

  return <>
    <div className="lab-between lab-bar">
      {!journey && <Selection label="Concept" options={screens} value={screens[screen]} choose={label => visit(screens.indexOf(label))}/>}
      <label>Preview state <select value={state} onChange={e => setState(e.target.value)}>
        {states.map(s => <option key={s}>{s}</option>)}
      </select></label>
    </div>
    <section aria-label="Marketplace concept" className="lab-shop">
      <div className="lab-between lab-brand">
        <button aria-label="Tibu home" onClick={() => visit(0)}><Logo size="lg"/></button>
        <span><MapPin/> Bandra, Mumbai</span>
        <div className="lab-row">
          <button aria-label="Search listings" className="lab-circle" onClick={() => visit(1)}><Search/></button>
          <button aria-label="Saved items" className="lab-circle" onClick={() => { clear(); setOnlySaved(true); visit(1); }}>
            <HeartIcon fill={saved.length ? 'currentColor' : 'none'}/>{saved.length || ''}</button>
        </div>
      </div>
      <div ref={title} tabIndex={-1} aria-label={screens[screen]} role="region" className="lab-region">
        {state === 'Loading' ? <div className="lab-grid" role="status" aria-label="Loading listings">
          {products.map(p => <Skeleton key={p.id} variant="rect" className="lab-placeholder"/>)}</div>
        : state === 'Error' ? <ErrorState message="We couldn’t load this selection. Check your connection and try again." onRetry={clear}/>
        : state === 'Empty' ? <EmptyState title="Nothing here yet" text="Browse all local finds to discover more makers."
          action={{ label: 'Explore all', onClick: () => { clear(); visit(1); } }}/>
        : <>
          {home && <>
            <div className="lab-hero">
              <div className="lab-copy">
                <span className="lab-kicker">The Bandra edit / 0{feature + 1}</span>
                <h1>{['A slice of home.', 'Made stitch by stitch.', 'A softer glow.', 'Little heirlooms.'][feature]}</h1>
                <p>{featured.name} by {featured.maker}</p>
                <button className="lab-primary" onClick={() => visit(2, featured)}>View {['cake', 'pouch', 'duo', 'set'][feature]} <ArrowRight/></button>
              </div>
              <div className="lab-cover"><img key={featured.id} src={featured.photo} alt={featured.name}/>
                <div className="lab-dots">{products.map((p, i) => <button key={p.id} aria-label={'Feature ' + p.name}
                  aria-pressed={i === feature} onClick={() => setFeature(i)}><span/></button>)}</div>
              </div>
            </div>
            <div className="lab-between lab-head"><h2>Local favourites</h2>
              <button onClick={() => { clear(); visit(1); }}>See all <ArrowRight/></button></div>
          </>}
          {search && <div className="lab-stack lab-search">
            <span className="lab-kicker">Local directory</span><h1>{onlySaved ? 'Saved finds' : 'Find your favourite'}</h1>
            <label className="lab-input"><Search/><input type="search" aria-label="Search products and makers"
              placeholder="Try cake, crochet or Khar" value={query} onChange={e => setQuery(e.target.value)}/></label>
            <div className="lab-row lab-wrap">
              <Selection label="Category" options={['All', ...products.map(p => p.kind)]} value={kind} choose={setKind}/>
              <button className="lab-outline" aria-pressed={today} onClick={() => setToday(!today)}>Available today</button>
              <button onClick={clear}>Clear filters</button>
            </div>
            <p role="status">{filtered.length} {filtered.length === 1 ? 'find' : 'finds'} near Bandra</p>
          </div>}
          {home || search ? <div className="lab-grid">
            {(home ? products : filtered).map(p => <article key={p.id}>
              <button className="lab-tile" onClick={() => visit(2, p)}>
                <img alt="" src={p.photo} width="416" height="416"/>
                <strong>{p.name}</strong><small>{p.maker} · {p.area}</small><b>{formatPrice(p.price)}</b>
              </button>{heart(p)}
            </article>)}
            {search && !filtered.length && <EmptyState title={onlySaved ? 'No saved matches' : 'No matches yet'}
              text={onlySaved ? 'Tap the heart on a listing to keep it here.' : 'Try a maker’s name or clear a filter.'}
              action={{ label: 'Browse all', onClick: clear }}/>}
          </div> : <>
            <button onClick={() => visit(back.screen, null, true)}><ArrowLeft/> Back to {screens[back.screen]}</button>
            <div className="lab-detail">
              <article><img src={current.photo} alt={current.name}/>{heart(current)}</article>
              <div className="lab-stack">
                <span className="lab-kicker">{current.kind} / {current.area}</span>
                <h1>{current.name}</h1><h2>{formatPrice(current.price)}</h2>
                <p>{current.copy}</p>
                <div className="lab-maker"><strong>{current.maker}</strong><Star/> 4.9 · Pickup {current.today ? 'today' : 'by arrangement'}</div>
                <div className="lab-row lab-wrap">{['WhatsApp', 'Call', 'Enquire'].map((action, i) =>
                  <button key={action} className={i ? 'lab-outline' : 'lab-primary'} onClick={() => setContact(action)}>
                    {i === 0 && <MessageCircle/>}{i === 1 && <Phone/>}{action}</button>)}</div>
                {contact && contact !== 'Enquire' && <p role="status">Sign in to contact {current.maker} via {contact}. Contact is disabled in this preview.</p>}
                <div hidden={contact !== 'Enquire'}><Enquiry key={current.id}/></div>
              </div>
            </div>
          </>}
        </>}
      </div>
    </section>
    {undo && <div className="lab-notice"><span role="status">{undo.had ? 'Removed from saved' : 'Saved'} · {undo.p.name}</span>
      <button onClick={() => { save(undo.p); setUndo(null); }}>Undo</button>
      <button aria-label="Dismiss" onClick={() => setUndo(null)}><X/></button></div>}
  </>;
}
