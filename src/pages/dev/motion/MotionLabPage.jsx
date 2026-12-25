import { useState } from 'react';
import { Moon, Sun, Accessibility, Flower2 } from 'lucide-react';
import { useReducedMotion } from '../../../lib/useReducedMotion';
import { prefersLess } from './motion';
import Concepts from './Concepts';
import Studio from './Studio';
import Upgrade from './upgrade/Upgrade';
import Journeys from './Journeys';

export default function MotionLabPage() {
  const [area, setArea] = useState(location.hash === '#lab' ? 'Concepts' : 'Upgrade');
  const [night, setNight] = useState(false);
  const [reduce, setReduce] = useState(false);
  const [bold, setBold] = useState(false);
  const system = useReducedMotion();
  const quiet = prefersLess(system, reduce);
  if (area === 'Upgrade') return <Upgrade leave={() => setArea('Concepts')}/>;
  return (
    <div className="f0" data-night={night} data-quiet={quiet} data-intensity={bold ? 'expressive' : 'subtle'}>
      <header className="lab-mast">
        <button className="lab-mark" onClick={() => setArea('Upgrade')} aria-label="Open Tibu 2.0"><Flower2 aria-hidden="true"/> Tibu 2.0</button>
        <nav aria-label="Review area" className="lab-row">
          {['Concepts', 'Interactions', 'Journeys'].map(name =>
            <button key={name} aria-pressed={area === name} onClick={() => setArea(name)}>{name}</button>)}
        </nav>
        <div className="lab-row">
          <button aria-pressed={bold} disabled={quiet} onClick={() => setBold(!bold)}
            aria-label="Expressive motion">{quiet ? 'Reduced' : bold ? 'Expressive' : 'Subtle'}</button>
          <button className="lab-circle" aria-label="Reduce motion" aria-pressed={quiet}
            disabled={system} onClick={() => setReduce(!reduce)}><Accessibility/></button>
          <button className="lab-circle" aria-label="Dark mode" aria-pressed={night}
            onClick={() => setNight(!night)}>{night ? <Sun/> : <Moon/>}</button>
        </div>
      </header>
      <main className="lab-width">
        {area === 'Concepts' && <Concepts/>}
        {area === 'Interactions' && <Studio quiet={quiet} bold={bold}/>}
        {area === 'Journeys' && <Journeys quiet={quiet}/>}
      </main>
      <footer className="lab-width"><span>F0 · Design preview</span><span>Sample listings · All actions stay here</span></footer>
    </div>
  );
}
