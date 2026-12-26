import Liquid from './Liquid';
import {flight,buzz} from './motion33';

export default function Heart({ui,entry,shop=false}){
  const active=(shop?ui.shops:ui.saved).includes(entry.id);
  return <button className="u-heart" aria-label={'Save '+entry.name} aria-pressed={active}
    onClick={e=>{
      const source=e.currentTarget;
      if(!ui.heart(entry.id,shop))return;
      if(!active){
        const target=[...source.closest('.u-app').querySelectorAll('.u-dock button:nth-child(3),.u-horizontal button:nth-child(3)')].find(b=>b.offsetWidth);
        flight(source,target);
      }
      buzz();
    }}><Liquid active={active}/></button>;
}
