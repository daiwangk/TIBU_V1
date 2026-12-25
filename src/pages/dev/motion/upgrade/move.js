/** Animate the new node from its last painted rectangle. */
export function move(node, from, duration=200) {
  const to=node.getBoundingClientRect();
  if (!to.width || !to.height || !from.width || !from.height) return;
  const x=from.left-to.left, y=from.top-to.top;
  if (Math.abs(x)+Math.abs(y)<1) return;
  node.animate([{transform:'translate('+x+'px,'+y+'px) scale('+from.width/to.width+','+from.height/to.height+')'},
    {transform:'none'}],{duration,easing:'cubic-bezier(.2,0,0,1)'});
}
