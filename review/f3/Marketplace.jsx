import { useLayoutEffect, useRef, useState } from 'react';
import { Check, Minimize2, X } from 'lucide-react';
import { screens, defaultFilters, items, initialSaved, makers } from './catalog';
import Header from './Header';
import Discovery from './Discovery';
import Detail from './Detail';
import Account from './Account';
import Sheet from './Sheet';
import Feedback from './Feedback';
import Navigation from './Navigation';
import { move } from './move';

const route = page => ({page, product:0, shop:0, category:0, tab:0, q:'', filters:defaultFilters});
export default function Marketplace({uploads, start, select, state, show, quiet, present, hide}) {
  const [last, reset] = useState(start);
  const [nav, change] = useState(route(start.page));
  const [saved, save] = useState(initialSaved);
  const [shops, follow] = useState([0,1]);
  const [area, locate] = useState('Set location');
  const [available, toggle] = useState(true);
  const [user, edit] = useState('Ananya Rao');
  const [modal, setModal] = useState('');
  const [initialPhoto, setPhoto] = useState(0);
  const anchor=useRef(null);
  function open(label,index=0) {if(label)anchor.current=document.activeElement?.getBoundingClientRect();setModal(label);setPhoto(index);}
  const [notice, notify] = useState(null);
  const [compact, compress] = useState(false);
  const [drafts, write] = useState({});
  const [visited, track] = useState([]);
  const recentSearch=useRef(null);
  const stack = useRef([]);
  const panel = useRef(null);
  const jump = useRef(null);
  const timer = useRef(null);
  const {page,product,shop} = nav;
  if (start !== last) {
    reset(start);
    change(route(start.page));
    notify(null);
  }
  const patch = data => change(v=>({...v,...data}));
  useLayoutEffect(()=>{
    stack.current=[];
    recentSearch.current=null;
    panel.current.scrollTop=0;
    return ()=>clearTimeout(timer.current);
  },[start]);
  useLayoutEffect(()=>{
    const root=panel.current;
    const dest=jump.current;
    if (!dest) return;
    jump.current=null;
    root.scrollTop=dest.scroll;
    const target=root.querySelector(page===3?'[data-hero]':'[data-card="'+dest.id+'"] .u-shot');
    const restore=dest.key && [...root.querySelectorAll('button')].find(el=>
      (el.getAttribute('aria-label')||el.textContent)===dest.key && el.offsetWidth);
    (restore||root.querySelector('main')).focus({preventScroll:true});
    if (target && dest.from && !quiet) move(target,dest.from,300);
    if(!quiet && dest.search)root.querySelector('.u-find:has(input)')?.animate([{transform:'scaleX(.85)',opacity:.6},{transform:'none',opacity:1}],{duration:200,easing:'cubic-bezier(.2,0,0,1)'});
    if (dest.search) [...root.querySelectorAll('input[type=search]')].find(input=>input.offsetWidth)?.focus({preventScroll:true});
  },[nav,page,quiet]);
  function go(next, options={}, returning=false) {
    const root=panel.current;
    const button=document.activeElement;
    if(page===1) recentSearch.current={nav,scroll:root.scrollTop};
    const prev=returning ? stack.current.pop() : next===1 && !Object.keys(options).length && recentSearch.current;
    const dest=prev?.nav || {...route(next),...options};
    const image=page===3 && returning ? root.querySelector('[data-hero]') :
      dest.page===3 && root.querySelector('[data-card="'+dest.product+'"] .u-shot');
    const rect=image && image.getBoundingClientRect();
    if (!returning) stack.current.push({nav,scroll:root.scrollTop,key:button.getAttribute('aria-label')||button.textContent});
    jump.current={id:product,scroll:prev?.scroll||0,key:prev?.key,from:rect && rect.bottom>0 && rect.top<innerHeight ? rect : null,search:options.search};
    if (dest.page===3) track(list=>[dest.product,...list.filter(id=>id!==dest.product)]);
    open(''); notify(null); show('Populated'); select(dest.page); change(dest);
  }
  function toast(text,undo) {
    clearTimeout(timer.current);
    notify({text,undo});
    if (!undo) timer.current=setTimeout(()=>notify(null),3500);
  }
  function heart(id,isShop=false) {
    const list=isShop ? shops : saved;
    const update=isShop ? follow : save;
    const active=list.includes(id);
    update(active ? list.filter(i=>i!==id) : [id,...list]);
    toast(active?'Removed from Saved':'Saved',()=>update(list));
  }
  const ui={anchor,uploads, initialPhoto,nav,patch,go,back:()=>go(page===7?6:0,{},true),saved,shops,heart,area,locate,
    available,toggle,user,edit,modal,open,toast,quiet,drafts,write,visited,
    item:items[product], maker:makers[page===3?items[product].maker:shop]};
  const contact=page===3||page===4;
  const exit=present && <button className="u-exit" aria-label="Exit presentation" onClick={()=>hide(false)}><Minimize2/></button>;
  return <div className="u-app" data-page={page} data-compact={compact}>
    <div className="u-scroll" ref={panel} onScroll={e=>{
      const y=e.currentTarget.scrollTop;
      if (compact ? y<12 : y>64) compress(!compact);
    }}>
      <Header ui={ui} exit={page===0 && exit}/>
      <main className="u-wrap u-content" key={[page,product,shop,state].join('-')} tabIndex={-1} aria-label={screens[page]}>
        {state!=='Populated' ? <Feedback {...{state,page}} retry={()=>show('Populated')} go={go}/> :
          contact ? <Detail key={String(uploads)} ui={ui}/> : page>=6 ? <Account ui={ui}/> : <Discovery ui={ui}/>}
      </main>
    </div>
    <div className="u-live" role="status">{notice && <div className="u-toast"><Check/>{notice.text}
      {notice.undo && <button onClick={()=>{notice.undo();notify(null);}}>Undo</button>}
      <button aria-label="Dismiss" onClick={()=>notify(null)}><X/></button></div>}</div>
    {(!contact || state==='Populated') && <Navigation ui={ui}/>}
    {modal && <Sheet key={modal} ui={ui}/>}
    {page!==0 && exit}
  </div>;
}
