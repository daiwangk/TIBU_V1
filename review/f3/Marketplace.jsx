import { useLayoutEffect, useRef, useState } from 'react';
import Notice from './Notice';
import { Minimize2 } from 'lucide-react';
import { screens, defaultFilters, items, initialSaved, makers } from './catalog';
import Header from './Header';
import Discovery from './Discovery';
import Detail from './Detail';
import Account from './Account';
import Sheet from './Sheet';
import Feedback from './Feedback';
import Navigation from './Navigation';
import { move } from './move';

const rails='.u-categories,.f3-types,.u-stores';
const timing={duration:200,easing:'cubic-bezier(.2,0,0,1)'};
const route = page => ({page, product:0, shop:0, category:0, tab:0, q:'', filters:defaultFilters});
export default function Marketplace({clip,uploads, start, select, state, show, quiet, present, hide}) {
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
  const [notice, notify] = useState([]);
  const [compact, compress] = useState(false);
  const [drafts, write] = useState({});
  const [visited, track] = useState([]);
  const recentSearch=useRef(null);
  const stack = useRef([]);
  const panel = useRef(null);
  const jump = useRef(null);
  const sequence=useRef(0);
  const {page,product,shop} = nav;
  if (start !== last) {
    reset(start);
    change(route(start.page));
    notify([]);
  }
  const patch = data => change(v=>({...v,...data}));
  useLayoutEffect(()=>{
    stack.current=[];
    recentSearch.current=null;
    panel.current.scrollTop=0;

  },[start]);
  useLayoutEffect(()=>{
    const root=panel.current;
    const dest=jump.current;
    if (!dest) return;
    jump.current=null;
    root.scrollTop=dest.scroll;
    if(dest.rails)root.querySelectorAll(rails).forEach((el,i)=>{el.scrollLeft=dest.rails[i]||0;});
    const target=root.querySelector(page===3?'[data-hero]':'[data-card="'+dest.id+'"] .u-shot');
    const restore=dest.key && [...root.querySelectorAll('button')].find(el=>
      (el.getAttribute('aria-label')||el.textContent)===dest.key && el.offsetWidth);
    (restore||root.querySelector('main')).focus({preventScroll:true});
    if (target && dest.from && !quiet) move(target,dest.from,300);
    if(!quiet && dest.search){
      const field=[...root.querySelectorAll('.u-find input')].find(el=>el.offsetWidth);
      field?.parentElement.animate([{transform:'scaleX(.87)',opacity:.65},{transform:'none',opacity:1}],timing);
      field?.animate([{opacity:.35,transform:'translateX(-6px)'},{opacity:1,transform:'none'}],timing);
    }
    if (dest.search) [...root.querySelectorAll('input[type=search]')].find(input=>input.offsetWidth)?.focus({preventScroll:true});
  },[nav,page,quiet]);
  function go(next, options={}, returning=false) {
    const root=panel.current;
    const button=document.activeElement;
    if(page===1) recentSearch.current={nav,scroll:root.scrollTop};
    const prev=returning ? stack.current.pop() : next===1 && Object.keys(options).every(k=>k==='search') && recentSearch.current;
    const dest=prev?.nav || {...route(next),...options};
    const image=page===3 && returning ? root.querySelector('[data-hero]') :
      dest.page===3 && root.querySelector('[data-card="'+dest.product+'"] .u-shot');
    const rect=image && image.getBoundingClientRect();
    if (!returning) stack.current.push({nav,scroll:root.scrollTop,rails:[...root.querySelectorAll(rails)].map(el=>el.scrollLeft),key:button.getAttribute('aria-label')||button.textContent});
    jump.current={id:product,rails:prev?.rails,scroll:prev?.scroll||0,key:prev?.key,from:rect && rect.bottom>0 && rect.top<innerHeight ? rect : null,search:options.search};
    if (dest.page===3) track(list=>[dest.product,...list.filter(id=>id!==dest.product)]);
    open(''); notify([]); show('Populated'); select(dest.page); change(dest);
  }
  function toast(text,undo,key='general') {
    const id=++sequence.current;
    notify(queue=>[...queue.filter(n=>n.key!==key).slice(-1),{id,text,undo,key}]);
  }
  function heart(id,isShop=false) {
    const list=isShop ? shops : saved;
    const update=isShop ? follow : save;
    const active=list.includes(id);
    update(active ? list.filter(i=>i!==id) : [id,...list]);
    const at=list.indexOf(id);
    toast(active?'Removed from Saved':'Saved',()=>update(current=>{
      const next=current.filter(i=>i!==id);
      if(active)next.splice(at,0,id);
      return next;
    }),(isShop?'shop':'product')+id);
  }
  const ui={clip,present,anchor,uploads, initialPhoto,nav,patch,go,back:()=>go(page===7?6:0,{},true),saved,shops,heart,area,locate,
    available,toggle,user,edit,modal,open,toast,quiet,drafts,write,visited,
    item:items[product], maker:makers[page===3?items[product].maker:shop]};
  const contact=page===3||page===4;
  const exit=present && <button className="u-exit" aria-label="Exit presentation" onClick={()=>hide(false)}><Minimize2/></button>;
  function pulse(event) {
    const icon=event.target.closest('.u-heart')?.querySelector('svg');
    if(!icon||quiet)return;
    icon.getAnimations().forEach(a=>a.cancel());
    const save=icon.parentElement.getAttribute('aria-pressed')!=='true';
    icon.animate([{transform:'scale(1)'},{transform:'scale(1.13,.8)'},{transform:save?'scale(.94,1.17)':'scale(.76)'},{transform:'none'}],{...timing,duration:300});
  }
  return <div className="u-app" onClickCapture={pulse} data-page={page} data-compact={compact}>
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
    <div className="u-live" role="status">{notice.map(n=><Notice key={n.id} entry={n} notify={notify}/>)}</div>
    {(!contact || state==='Populated') && <Navigation ui={ui}/>}
    {modal && <Sheet key={modal} ui={ui}/>}
    {page!==0 && exit}
  </div>;
}
