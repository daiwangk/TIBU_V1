import {flushSync} from 'react-dom';
import {useState} from 'react';
import {ArrowLeft,RotateCcw} from 'lucide-react';
import {useReducedMotion} from '../../../../lib/useReducedMotion';
import SquashToggle from '../demos/SquashToggle';
import ProgressButton from '../demos/ProgressButton';
import VelocityTilt from '../demos/VelocityTilt';
import LiquidHeart from '../demos/LiquidHeart';
import ConfirmPulse from '../demos/ConfirmPulse';
import AsciiPreloader from '../demos/AsciiPreloader';
import Study from './Study';
import './signature.css';

const previous={1:SquashToggle,6:ProgressButton,9:VelocityTilt,10:LiquidHeart,11:ConfirmPulse,26:AsciiPreloader};
const studies=[
 [1,'Soft switch','Tap the thumb in both directions. The previous thumb selector missed the button’s single span.'],
 [6,'Button to progress','Check real photos. Cached images can complete in a single paint. Use Fail next to test recovery.'],
 [9,'Tactile cards','Press the photo, release or scroll. The earlier tilt responds only to a mouse.'],
 [10,'Liquid heart','Save, reverse the fill, then try a failed change. The earlier heart swapped colours.'],
 [11,'Confirmation ripple','Compare the label pulse with one ring after a verified local write.'],
 [26,'The TIBU path','Replay the approved mark. ASCII remains here for comparison only.'],
 [27,'From card to detail','Open and return. The same image anchors both views.'],
 [28,'Save to dock','Tap the heart and follow its path to Saved.'],
 [29,'Gallery tones','Change the photograph to sample its colour in the surround.'],
 [30,'Category selection','Switch categories quickly. Only the selected tile settles.'],
 [31,'Pull to refresh','Pull the handle down or tap to recheck local photography. No live data is fetched.'],
 [32,'Contact in context','Scroll inside this listing. The contact button stays reachable.'],
 [33,'Look closer','Pinch and pan inside the photo, or use zoom buttons and arrow keys.'],
 [34,'Filter to chip','Apply a price limit. Tap the selected chip to clear it.'],
 [35,'Search in reach','Scroll inside the result list, then search for cake.'],
 [36,'Enquiry receipt','Check a local draft and retry a failure. No message leaves this preview.'],
 [37,'Colour handoff','Advance photos to see a sampled surface resolve into the decoded image.'],
 [38,'Quiet haptics','Opt in to try a short tap on supported devices.']
];

export default function Signature({back,explore}){
  const [index,pick]=useState(3), [mode,speed]=useState('Normal'), [key,replay]=useState(0);
  const [n,name,hint]=studies[index];
  const Old=previous[n], system=useReducedMotion(), quiet=system||mode==='Reduced';
  const slow=!quiet&&mode==='0.5×';
  function choose(i){pick(i);document.body.dataset.buzz='no';}
  function play(){
    document.body.dataset.buzz='no';
    flushSync(()=>replay(key+1));
    const pane=document.querySelector('.s-panes section:last-child');
    pane.scrollIntoView({block:'nearest'});
    if(n===38||n===26)return;
    if(n===32||n===35){pane.querySelector('.s-scroller').scrollTop=120;return;}
    const target=pane.querySelector(({30:'button:nth-child(2)',33:'[aria-label="Zoom in"]'})[n]||'button');
    target?.click();
  }
  return <main className="s-studio" data-slow={slow} data-quiet={quiet}>
    <header><button onClick={back}><ArrowLeft/>Motion Lab</button><button className="s-action" onClick={explore}>Explore marketplace</button></header>
    <div className="s-content">
      <small>TIBU / F3.3 &nbsp; · &nbsp; MOTION COLLECTION</small>
      <h1>{name}</h1>
      <div className="s-row">
        <select aria-label="Choose interaction" value={index} onChange={e=>choose(+e.target.value)}>
          {studies.map(([id,title],i)=><option key={id} value={i}>{String(id).padStart(2,'0')} · {title}</option>)}
        </select>
        <button onClick={play}><RotateCcw/>Replay</button>
      </div>
      <div className="s-row" role="group" aria-label="Playback">
        {['Normal','0.5×','Reduced'].map(v=><button key={v} disabled={system&&v!=='Reduced'} aria-pressed={system?v==='Reduced':mode===v} onClick={()=>speed(v)}>{v}</button>)}
      </div>
      <p>{system?'System reduced motion is active. ':''}{hint}</p>
      <div className="s-panes" key={n+'-'+key+'-'+mode}>
        {Old&&<section><h2>Before · F3.2</h2><div className="f0" data-quiet={quiet} data-intensity="subtle"><Old quiet={quiet}/></div></section>}
        <section><h2>{Old?'After':'Study '+n} · F3.3</h2><Study n={n}/></section>
      </div>
      <div className="s-row"><button onClick={()=>choose((index+17)%18)}>Previous</button>
        <small>{index+1} / 18</small><button onClick={()=>choose((index+1)%18)}>Next</button></div>
    </div>
  </main>;
}
