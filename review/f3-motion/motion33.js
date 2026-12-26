export const ease='cubic-bezier(.2,0,0,1)';
export const quiet=el=>matchMedia('(prefers-reduced-motion: reduce)').matches || !!el?.closest('[data-quiet=true]');
export function animate(el,frames,duration=200){
  if(!el || quiet(el) || !el.animate)return;
  el.getAnimations().filter(a=>a.id==='signature').forEach(a=>a.cancel());
  return el.animate(frames,{duration:duration*(el.closest('[data-slow=true]')?2:1),easing:ease,id:'signature'});
}
export function flight(source, target){
  if(!target||!source||quiet(source)||!target.offsetWidth)return;
  const a=source.getBoundingClientRect(), b=target.getBoundingClientRect();
  if(!a.width||b.bottom<0||b.top>innerHeight)return;
  const dot=document.createElement('span');
  dot.className='s-flight';
  dot.setAttribute('aria-hidden','true');
  dot.append(source.querySelector('svg').cloneNode(true));
  const host=source.closest('dialog')||document.body;
  host.querySelector('.s-flight')?.remove();
  host.append(dot);
  const root=dot.getBoundingClientRect();
  const x=a.left+a.width/2-root.x-11,y=a.top+a.height/2-root.y-11;
  const dx=b.left+b.width/2-root.x-11,dy=b.top+b.height/2-root.y-11;
  const pos=(i,j,k)=>'translate('+i+'px,'+j+'px) scale('+k+')';
  const anim=dot.animate?.([{transform:pos(x,y,1)},{transform:pos((x+dx)/2,(y+dy)/2-26,.82),opacity:1},
    {transform:pos(dx,dy,.42),opacity:0}],{duration:source.closest('[data-slow=true]')?600:300,easing:ease});
  if(!anim)return dot.remove();
  anim.finished.then(()=>dot.remove(),()=>dot.remove());
}
export function buzz(){
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches && document.body.dataset.buzz==='yes') {
    try { return navigator.vibrate?.(12); } catch {return false;}
  }
}
export function accent(img){
  if(!img.naturalWidth)return;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  try{
    ctx.drawImage(img,0,0,1,1);
    const [r,g,b]=ctx.getImageData(0,0,1,1).data;
    return 'rgb('+r+' '+g+' '+b+')';
  }catch{return;}
}
export function reveal(img){
  const tint=accent(img);
  const frame=img.closest('.u-photo,.s-photo');
  if(frame)frame.style.setProperty('--sample',tint||'var(--tint,#eee8e4)');
  const viewer=img.closest('.s-viewer,.u-gallery');
  if(viewer)viewer.style.setProperty('--sample',tint||'var(--tint,#eee8e4)');
  animate(img,[{opacity:.45},{opacity:1}]);
}
export async function receipt(){
  // A real local operation. Never persist an enquiry or imply delivery.
  const key='tibu.review.check';
  sessionStorage.setItem(key,'ok');
  const value=sessionStorage.getItem(key);
  sessionStorage.removeItem(key);
  if(value!=='ok')throw new Error('Storage unavailable');
}
