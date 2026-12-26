import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Columns2, Moon, Sun, Maximize2, SlidersHorizontal, X, Play, Monitor, Smartphone } from 'lucide-react';
import { useReducedMotion } from '../../../../lib/useReducedMotion';
import { screens } from './catalog';
import { pack } from './media';
import Marketplace from './Marketplace';
import './design.css';
import './details.css';
import './motion.css';
import './client.css';
import Signature from './Signature';
import Welcome from './Welcome';

export default function Upgrade({ leave }) {
  const [collection,showCollection]=useState(document.title==='TIBU F3.3' && location.hash!=='#market');
  const [slow,rate]=useState(false);
  const [buzz,enable]=useState(false);
  const [clip,setClip]=useState('');
  useEffect(()=>()=>{if(clip)URL.revokeObjectURL(clip);},[clip]);
  const [client,pair]=useState(0);
  const captions=['Splash','Desserts','Handmade','Fashion','Category','Seller identity','Videos','Product grid','Sticky tabs','Nearby'];
  const [references,update]=useState({});
  const [intro,begin]=useState(false);
  const [screen, select] = useState(0);
  const [uploads, changePhotos] = useState(false);
  const [night, theme] = useState(false);
  const [reduce, motion] = useState(false);
  const [mode, choose] = useState('Responsive');
  const [state, show] = useState('Populated');
  const [present, hide] = useState(false);
  const [compare, side] = useState(false);
  const [width, resize] = useState(window.innerWidth >= 1024 ? 1440 : 390);
  const [preview, setPreview] = useState(0);
  const [start, setStart] = useState({ page: 0 });
  const settings = useRef(null);
  const comparison = useRef(null);
  const quiet = useReducedMotion() || reduce;
  useEffect(() => {
    function escape(e) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) hide(false);
    }
    window.addEventListener('keydown',escape);
    return () => window.removeEventListener('keydown',escape);
  }, []);
  useEffect(()=>{
    document.body.dataset.buzz=buzz&&!quiet&&!collection?'yes':'no';
    return ()=>{delete document.body.dataset.buzz;};
  },[buzz,quiet,collection]);
  if(collection)return <Signature back={leave} explore={()=>{showCollection(false);hide(false);}}/>;
  function open(index) {
    show('Populated');
    select(index);
    setStart({ page:index });
  }
  const shot = screens[preview] + '-' + width;
  const control = <select aria-label="Choose screen" value={intro?'intro':screen} onChange={e => {begin(e.target.value==='intro');if(e.target.value!=='intro')open(Number(e.target.value));}}>
    <option value="intro">First visit</option>
    {screens.map((name,i) => <option key={name} value={i}>{name}</option>)}
  </select>;
  return <div className="up" data-slow={slow} data-night={night} data-quiet={quiet} data-size={mode} data-present={present}>
    {!present && <header className="u-tools">
      <button onClick={document.title==='TIBU F3.3'?()=>showCollection(true):leave} aria-label={document.title==='TIBU F3.3'?'F3.3 motion collection':'Motion Lab'}><ArrowLeft/><span>{document.title==='TIBU F3.3'?'F3.3':'Motion Lab'}</span></button>
      {control}
      <button aria-label="Compare" onClick={() => { pair(0);setPreview(screen); side(true); comparison.current.showModal(); }}><Columns2/><span>Compare</span></button>
      <button aria-label="Dark mode" aria-pressed={night} onClick={() => theme(!night)}>{night ? <Sun/> : <Moon/>}</button>
      <button aria-label="Preview options" onClick={() => settings.current.showModal()}><SlidersHorizontal/></button>
      <button aria-label="Present" onClick={() => hide(true)}><Maximize2/></button>
    </header>}
    <dialog className="u-settings" ref={settings} aria-label="Preview options">
      <div className="u-between"><h2>Preview options</h2><button aria-label="Close options" onClick={() => settings.current.close()}><X/></button></div>
      <button className="u-secondary" onClick={()=>{settings.current.close();showCollection(true);}}>F3.3 · Signature studies</button>
      <label>Viewport<select value={mode} onChange={e=>choose(e.target.value)}>{['Responsive','Phone','Tablet','Desktop'].map(s=><option key={s}>{s}</option>)}</select></label>
      <label>Screen state<select value={state} onChange={e=>show(e.target.value)}>{['Populated','Loading','Empty','Error'].map(s=><option key={s}>{s}</option>)}</select></label>
      {pack.photos?.seller0 && <label><input type="checkbox" checked={uploads}
        onChange={e=>changePhotos(e.target.checked)}/>Test seller photos</label>}
      <label><input type="checkbox" checked={quiet} disabled={quiet && !reduce} onChange={e=>motion(e.target.checked)}/> Reduce motion</label>
      <label><input type="checkbox" checked={slow} disabled={quiet} onChange={e=>rate(e.target.checked)}/>0.5× signature motion</label>
      <label><input type="checkbox" checked={buzz&&!quiet} disabled={!navigator.vibrate||quiet} onChange={e=>enable(e.target.checked)}/>{navigator.vibrate?'Enable light haptics':'Haptics unavailable'}</label>
      <label>Storefront video · local only<input type="file" accept="video/*" onChange={e=>{
        const file=e.target.files[0];
        if(file)setClip(URL.createObjectURL(file));
        e.target.value='';
      }}/></label>
      {clip && <button onClick={()=>setClip('')}>Remove local video</button>}
      {uploads && <p>Home and Search show mixed lighting, framing and image sizes. Open a product to check the entire photo.</p>}
      <p>Sample listings only. Changes reset when you reload or leave Tibu 2.0. Press Escape to exit presentation.</p>
      <button className="u-primary" onClick={() => settings.current.close()}>Done</button>
    </dialog>
    {intro ? <Welcome references={references} finish={()=>{begin(false);open(0);hide(false);}}/> : <div className="u-frame">
      <Marketplace {...{clip,uploads, start, select, state, show, quiet, present, hide}}/>
    </div>}
    <dialog className="u-comparison" ref={comparison} onClose={()=>side(false)} aria-label="Current and upgraded Tibu">
      {compare && <>
        <header className="u-between">
          <select aria-label="Compare screen" value={preview} onChange={e=>setPreview(Number(e.target.value))}>
            {screens.map((name,i)=><option value={i} key={name}>{name}</option>)}
          </select>
          <div className="u-flex">{[390,1440].map(w=><button key={w} aria-label={'Compare at '+w} aria-pressed={w===width}
            onClick={()=>resize(w)}>{w===390 ? <Smartphone/> : <Monitor/>}{w}</button>)}
            <button aria-label="Close comparison" onClick={()=>comparison.current.close()}><X/></button></div>
        </header>
        <details className="f31-compare"><summary>Compare all 10 client screens</summary>
          <label>Choose 01–10 together<input multiple type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{
            Array.from(e.target.files).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})).slice(0,10).forEach((file,i)=>{
              const n=Number(file.name.match(/^(\d+)/)?.[1])||i+1;
              const reader=new FileReader();reader.onload=()=>update(old=>({...old,[n]:reader.result}));reader.readAsDataURL(file);
            });pair(1);
          }}/></label>
          <select aria-label="Client screen" value={client} onChange={e=>pair(Number(e.target.value))}><option value="0">Current app</option>
          {captions.map((name,i)=><option key={name} value={i+1}>{i+1}. {name}</option>)}</select>
        </details>
        {client>0?<div className="u-pair" data-width="390">
          <figure><figcaption>Client · {captions[client-1]}</figcaption>{references[client]?<img alt="Local client reference" src={references[client]}/>:<p>Choose the numbered images above. Files stay on this device.</p>}</figure>
          <figure><figcaption>F3.1 · {captions[client-1]}</figcaption><img alt="Refined capture" src={pack.after?.['ref'+client]}/></figure>
        </div>:<>
        <div className="f3-upload"><label>Client reference · local only <input key={shot} type="file" accept="image/png,image/jpeg,image/webp"
          onChange={e=>{const file=e.target.files[0];if(!file)return;
            const reader=new FileReader();reader.onload=()=>update(old=>({...old,[shot]:reader.result}));reader.readAsDataURL(file);
          }}/></label>{references[shot]&&<button onClick={()=>update(old=>({...old,[shot]:null}))}>Restore current</button>}</div>
        {pack.after ? <div className="u-pair" data-width={width}>
          {[references[shot]?'Client reference':'Current','Tibu 2.0'].map((label,i)=><figure key={label}>
            <figcaption>{label}</figcaption><img alt={label + ' ' + screens[preview]} src={i ? pack.after[shot] : references[shot] || pack.references[shot]}/>
          </figure>)}
        </div> : <p>Use the complete review ZIP for matched captures.</p>}
        <p>{references[shot]?'Local reference · Cleared on reload':'Light mode · Matched sample listings · Starting views'}</p>
        <div className="u-between"><button aria-label="Previous comparison" onClick={()=>setPreview((preview+7)%8)}><ArrowLeft/></button>
          <button className="u-primary" onClick={()=>{comparison.current.close();open(preview);}}><Play/> Explore {screens[preview]}</button>
          <button aria-label="Next comparison" onClick={()=>setPreview((preview+1)%8)}><ArrowRight/></button></div>
        </>}
      </>}
    </dialog>
  </div>;
}
