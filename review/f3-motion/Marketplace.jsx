import {takePhoto,transfer,stopTransfer,useCompact} from './mobile';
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
  const scrollHeader=useCompact();
  useLayoutEffect(()=>stopTransfer,[]);
  const [compact, compress] = useState(false);
  const [drafts, write] = useState({});
  const [visited, track] = useState([]);
  const filterOrigin=useRef(null);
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
    if(filterOrigin.current){
      const chip=root.querySelector('.u-filters button:nth-child(2),.u-summary button');
      if(chip&&!quiet)move(chip,filterOrigin.current);
      filterOrigin.current=null;
    }
    const dest=jump.current;
    if (!dest) return;
    jump.current=null;
    root.scrollTop=dest.scroll;
    compress(Boolean(dest.compact));
    if(dest.rails)root.querySelectorAll(rails).forEach((el,i)=>{el.scrollLeft=dest.rails[i]||0;});
    const target=root.querySelector(page===3?'[data-hero]':'[data-card="'+dest.id+'"] .u-shot');
    const restore=dest.key && [...root.querySelectorAll('button')].find(el=>
      (el.getAttribute('aria-label')||el.textContent)===dest.key && el.offsetWidth);
    (restore||root.querySelector('main')).focus({preventScroll:true});
    if (target && dest.from && !quiet) transfer(target,dest.from);
    if(!quiet && dest.search){
      const field=[...root.querySelectorAll('.u-find input')].find(el=>el.offsetWidth);
      field?.parentElement.animate([{transform:'scaleX(.87)',opacity:.65},{transform:'none',opacity:1}],timing);
      field?.animate([{opacity:.35,transform:'translateX(-6px)'},{opacity:1,transform:'none'}],timing);
    }
    if (dest.search) [...root.querySelectorAll('input[type=search]')].find(input=>input.offsetWidth)?.focus({preventScroll:true});
  },[nav,page,quiet]);
  const backHandler=useRef(null);
  useLayoutEffect(()=>{
    backHandler.current=()=>go(page===7?6:0,{},true);
  });
  useLayoutEffect(()=>{
    const onBack=()=>{if(stack.current.length)backHandler.current();};
    window.addEventListener('popstate',onBack);
    return ()=>window.removeEventListener('popstate',onBack);
  },[]);
  function go(next, options={}, returning=false) {
    if(!returning && document.title==='TIBU F3.4'){
      try{history.pushState({motion33:true},'');}catch{/* Local files retain the in-app Back action. */}
    }
    document.querySelector('.s-flight')?.remove();
    const root=panel.current;
    const button=document.activeElement;
    if(page===1) recentSearch.current={nav,scroll:root.scrollTop};
    const prev=returning ? stack.current.pop() : next===1 && Object.keys(options).every(k=>k==='search') && recentSearch.current;
    const dest=prev?.nav || {...route(next),...options};
    const image=page===3 && returning ? root.querySelector('[data-hero]') :
      dest.page===3 && root.querySelector('[data-card="'+dest.product+'"] .u-shot');
    const rect=takePhoto(image||null);
    if (!returning) stack.current.push({nav,compact,scroll:root.scrollTop,rails:[...root.querySelectorAll(rails)].map(el=>el.scrollLeft),key:button.getAttribute('aria-label')||button.textContent});
    jump.current={compact:prev?.compact,id:product,rails:prev?.rails,scroll:prev?.scroll||0,key:prev?.key,from:rect && rect.bottom>0 && rect.top<innerHeight ? rect : null,search:options.search};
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
    // Verify the local fixture write before showing the receipt.
    try{
      const key='f33.'+(isShop?'maker':'listing')+id;
      sessionStorage.setItem(key,String(!active));
      sessionStorage.removeItem(key);
    }catch{
      toast('Couldn’t save. Allow local storage and try again.');return false;
    }
    update(active ? list.filter(i=>i!==id) : [id,...list]);
    const at=list.indexOf(id);
    toast(active?'Removed from Saved':'Saved',()=>update(current=>{
      const next=current.filter(i=>i!==id);
      if(active)next.splice(at,0,id);
      return next;
    }),(isShop?'shop':'product')+id);
    return true;
  }
  const applyFilter=(filters,button)=>{filterOrigin.current=button.getBoundingClientRect();patch({filters});};
  const ui={applyFilter,clip,present,anchor,uploads, initialPhoto,nav,patch,go,back:()=>history.state?.motion33&&stack.current.length?history.back():go(page===7?6:0,{},true),saved,shops,heart,area,locate,
    available,toggle,user,edit,modal,open,toast,quiet,drafts,write,visited,
    item:items[product], maker:makers[page===3?items[product].maker:shop]};
  const contact=page===3||page===4;
  const exit=present && <button className="u-exit" aria-label="Exit presentation" onClick={()=>hide(false)}><Minimize2/></button>;
  return <div className="u-app" data-page={page} data-compact={compact}>
    <div className="u-scroll" ref={panel} onScroll={e=>{
      if(page===0||page===1)return scrollHeader(e.currentTarget,compact,compress);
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
