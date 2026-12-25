import { Heart, House, MessageCircle, Phone, Search, UserRound } from 'lucide-react';
import { screens } from './catalog';

export default function Navigation({ui,top=false,inline=false}) {
  const {nav:{page},go,open}=ui;
  if (!top && (page===3||page===4)) return <nav className={inline?'u-contact u-inline':'u-contact'} aria-label="Contact seller">
    <button className="u-primary" onClick={()=>open('Ask seller')}><MessageCircle/>{page===3?'Ask seller':'Chat with seller'}</button>
    <button onClick={()=>open('WhatsApp')}>WhatsApp</button>
    <button onClick={()=>open('Call')}><Phone/>Call</button>
  </nav>;
  const active=page===2 ? 1 : page===7 ? 6 : page;
  return <nav className={top?'u-horizontal':'u-dock'} aria-label="Main">
    {[[0,House],[1,Search],[5,Heart],[6,UserRound]].map(([i,Icon])=>
      <button key={i} onClick={()=>go(i)} aria-current={active===i?'page':undefined}><Icon/>{screens[i]}</button>)}
  </nav>;
}
