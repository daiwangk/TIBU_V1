import {animate} from './motion33';

// Use the target's own photograph. No clones block taps during the handoff.
export function move(node,from,duration=200) {
  const to=node.getBoundingClientRect();
  if(!to.width||!to.height||!from.width||!from.height)return;
  const x=from.left-to.left,y=from.top-to.top;
  if(Math.abs(x)+Math.abs(y)<1)return;
  animate(node,[{transformOrigin:'top left',transform:'translate('+x+'px,'+y+'px) scale('+from.width/to.width+','+from.height/to.height+')'},
    {transformOrigin:'top left',transform:'none'}],duration);
}
