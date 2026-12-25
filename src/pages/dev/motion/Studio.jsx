import { useRef, useState } from 'react';
import { RotateCcw, Columns2 } from 'lucide-react';
import { catalogue } from './registry';
import DemoFrame from './DemoFrame';

export default function Studio({ quiet, bold }) {
  const [id, select] = useState(10);
  const [compare, setCompare] = useState(false);
  const [cycle, replay] = useState(0);
  const stages = useRef(null);
  const paired = [1, 3, 5, 6, 10, 11, 12, 13, 14, 16, 17, 18, 20, 21, 23, 26].includes(id);
  function playBoth() {
    for (const stage of stages.current.children) stage.querySelector('button')?.click();
  }
  const demo = catalogue[id - 1];
  return <section className="lab-studio">
    <div className="lab-between lab-head"><h1>Interactions</h1>
      <span className="lab-kicker">{String(id).padStart(2, '0')} / 26</span></div>
    <div className="lab-work">
      <nav aria-label="Interaction index">{catalogue.map(d =>
        <button key={d.id} aria-pressed={id === d.id} onClick={() => select(d.id)}>
          <small>{String(d.id).padStart(2, '0')}</small>{d.name}</button>)}</nav>
      <section className="lab-stack">
        <select aria-label="Interaction" value={id} onChange={e => select(Number(e.target.value))}>
          {catalogue.map(d => <option key={d.id} value={d.id}>{d.id} · {d.name}</option>)}
        </select>
        <div className="lab-between">
          <span className="lab-kicker">{demo.use}</span>
          <div className="lab-row"><button aria-pressed={compare} disabled={quiet} onClick={() => setCompare(!compare)}><Columns2/> Compare</button>
            <button onClick={() => replay(c => c + 1)}><RotateCcw/> Reset</button></div>
        </div>
        {compare && !quiet && paired && <button className="lab-outline" onClick={playBoth}>Play both</button>}
        <div ref={stages} className="lab-pair" key={id + '-' + cycle}>
          {(compare && !quiet ? [false, true] : [bold]).map(value => <div key={String(value)}
            className="lab-stage" data-intensity={value ? 'expressive' : 'subtle'}>
            <small>{quiet ? 'Reduced' : value ? 'Expressive' : 'Subtle'}</small>
            <DemoFrame id={id} quiet={quiet} bold={value}/>
          </div>)}
        </div>
        <div aria-live="polite" className="lab-notes"><h2>{demo.name}</h2><b>{demo.decision}</b><p>{demo.note}</p></div>
        <div className="lab-between">
          <button disabled={id === 1} onClick={() => select(id - 1)}>Previous</button>
          <button className="lab-primary" disabled={id === 26} onClick={() => select(id + 1)}>Next interaction</button>
        </div>
      </section>
    </div>
  </section>;
}
