import { useState } from 'react';
import { journeys } from './examples';
import Selection from './Selection';
import Concepts from './Concepts';
import Enquiry from './Enquiry';
import SquashToggle from './demos/SquashToggle';
import DragLift from './demos/DragLift';
import DepthCarousel from './demos/DepthCarousel';
import DeleteCollapse from './demos/DeleteCollapse';

export default function Journeys({ quiet }) {
  const [step, setStep] = useState(0);
  return <>
    <div className="lab-head"><span className="lab-kicker">Walkthroughs / 05</span><h1>Try a journey</h1></div>
    <Selection label="Journey" options={journeys} value={journeys[step]} choose={name => setStep(journeys.indexOf(name))}/>
    {step < 2 ? <Concepts key={step} start={step} journey/> :
      <section className="lab-shop lab-stack" key={step}>
        <span className="lab-kicker">{step === 4 ? 'Buyer · Crumb & Co.' : 'Seller preview'}</span>
        <h2>{journeys[step]}</h2>
        {step === 2 && <SquashToggle scenario/>}
        {step === 3 && <DragLift scenario quiet={quiet} gallery={DepthCarousel} removal={DeleteCollapse}/>}
        {step === 4 && <Enquiry/>}
      </section>}
  </>;
}
