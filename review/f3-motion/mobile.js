import {useRef} from 'react';
import {animate,quiet} from './motion33';

// Pointer events observe intent without capturing the scroll gesture.
export function usePress(){
  const gesture=useRef(null);
  function cancel(){
    if(gesture.current){
      gesture.current.cancelled=true;
      delete gesture.current.node.dataset.down;
    }
  }
  function check(e){
    const g=gesture.current;
    if(g && Math.hypot(e.clientX-g.x,e.clientY-g.y)>8)cancel();
  }
  return {
    onPointerDown(e){
      cancel();
      if(!e.isPrimary||e.button!==0)return;
      gesture.current={node:e.currentTarget,x:e.clientX,y:e.clientY};
      e.currentTarget.dataset.down='true';
    },
    onPointerMove:check,onPointerCancel:cancel,onPointerLeave(e){
      if(e.buttons)cancel();
    },
    onPointerUp(e){check(e);delete e.currentTarget.dataset.down;},
    onClickCapture(e){
      if(e.detail&&gesture.current?.cancelled){e.preventDefault();e.stopPropagation();}
      gesture.current=null;
    }
  };
}

// Fixed viewport coordinates avoid nested clipping and double scroll offsets.
let active;
export function takePhoto(node){
  const rect=active?.frame.getBoundingClientRect()||node?.getBoundingClientRect();
  active?.stop();
  return rect;
}
export function transfer(node,from){
  active?.stop();
  if(!node||!from||quiet(node)||!from.width||!node.animate)return;
  const to=node.getBoundingClientRect();
  const rail=node.closest('.u-scroll,.s-panes section');
  const bounds=rail.getBoundingClientRect();
  const left=Math.max(0,bounds.left),right=Math.min(document.documentElement.clientWidth,bounds.right);
  const fits=r=>r.width>0&&r.left>=left-1&&r.right<=right+1&&r.bottom>0&&r.top<innerHeight;
  if(!fits(from)||!fits(to)||Math.abs(from.height/from.width-to.height/to.width)>.025)return;
  const photo=node.querySelector('.u-photo,img');
  if(!photo)return;
  const frame=document.createElement('div');
  frame.className='mobile-transfer';
  frame.setAttribute('aria-hidden','true');
  const clone=photo.cloneNode(true);
  const img=clone.matches('img')?clone:clone.querySelector('img');
  img.loading='eager';
  img.style.objectFit=getComputedStyle(photo.matches('img')?photo:photo.querySelector('img')).objectFit;
  frame.append(clone);
  Object.assign(frame.style,{width:to.width+'px',height:to.height+'px',borderRadius:getComputedStyle(node).borderRadius});
  frame.dataset.slow=node.closest('[data-slow=true]')?'true':'false';
  document.body.append(frame);
  const position=r=>'translate('+r.left+'px,'+r.top+'px) scale('+r.width/to.width+')';
  // Hold the final rectangle even between WAAPI completion and cleanup.
  frame.style.transform=position(to);
  const player=animate(frame,[{transform:position(from)},{transform:position(to)}],300);
  if(!player){frame.remove();return;}
  const cleanup=new AbortController();
  const options={signal:cleanup.signal,passive:true};
  photo.style.visibility='hidden';
  function stop(){
    if(!frame.isConnected)return;
    cleanup.abort();
    player.cancel();
    frame.remove();
    photo.style.removeProperty('visibility');
    active=null;
  }
  active={frame,stop};
  player.finished.then(stop,stop);
  window.addEventListener('resize',stop,options);
  window.visualViewport?.addEventListener('resize',stop,options);
  window.addEventListener('orientationchange',stop,options);
  const scroll=node.closest('.u-scroll,.s-studio');
  const y=scroll?.scrollTop;
  scroll?.addEventListener('scroll',()=>{if(scroll.scrollTop!==y)stop();},options);
  window.addEventListener('keydown',e=>{if(e.key==='Escape')stop();},options);
}
export function stopTransfer(){active?.stop();}

// Track the current turning point rather than toggling at a single offset.
export function useCompact(){
  const edge=useRef(0);
  return (el,small,update)=>{
    const y=Math.max(0,Math.min(el.scrollTop,el.scrollHeight-el.clientHeight));
    edge.current=small?Math.max(edge.current,y):Math.min(edge.current,y);
    if(small ? y<=5||edge.current-y>32 : y>68&&y-edge.current>46){
      edge.current=y;
      update(!small);
    }
  };
}
