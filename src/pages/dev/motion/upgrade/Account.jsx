import { Bell, BellRing, ChevronRight, CircleHelp, Clock3, ExternalLink, Heart, MessageCircle, Package, Pencil,
  Plus, ShieldCheck, Star, Store, Video, BadgeCheck, ArrowUpRight } from 'lucide-react';
import { items } from './catalog';
import Photo from './Photo';
import Listings from './Listings';
import { formatPrice } from '../../../../lib/format';

export default function Account({ui}) {
  const {go,user,open,nav:{page},available,toggle,toast,maker,visited}=ui;
  const rows=list=><div className="u-rows">{list.map(([Icon,name,action,count])=>
    <button key={name} onClick={action||(()=>open(name))}><Icon/>{name}{count && <b>{count}</b>}<ChevronRight/></button>)}</div>;
  if (page===6) return <div className="u-account">
    <div><div className="u-person">
      <span className="u-avatar">{user.split(/\s+/).slice(0,2).map(s=>s[0])}</span>
      <div><h1>{user}</h1><small>review@example.invalid</small></div>
      <button className="u-secondary" onClick={()=>open('Edit profile')}><Pencil/>Edit</button></div>
      <button className="u-promo" onClick={()=>go(7)}><span><Store/>Seller dashboard<ArrowUpRight/></span>
        <strong>{maker.name}</strong><Photo item={items[0]}/></button>
      {ui.saved.length>0 && <div className="u-shelf"><h2>Saved</h2><div>{ui.saved.slice(0,3).map(id=>
          <button key={id} aria-label={items[id].name} onClick={()=>go(3,{product:id})}><Photo item={items[id]}/></button>)}</div>
          <button className="u-link" onClick={()=>go(5)}>See all<ChevronRight/></button></div>}
    </div>
    <div><h2>Your activity</h2>
      {rows([[MessageCircle,'Messages',null,2],[Bell,'Notifications'],[Heart,'Saved',()=>go(5),ui.saved.length||''],
        [Clock3,'Recently viewed'],[MessageCircle,'Previously connected'],[BellRing,'Notification settings']])}
      <h2>Tibu</h2>{rows([[CircleHelp,'Help'],[ShieldCheck,'Privacy'],[ShieldCheck,'Terms']])}</div>
    {visited.length>0 && <section><h2>Recently viewed</h2><Listings ui={ui} list={visited.map(i=>items[i])}/></section>}
  </div>;
  return <div className="u-account u-seller">
    <div>
      <div className="u-shop">
        <Photo item={items[0]} eager/>
        <button onClick={()=>go(4)} aria-label="View public page"><ExternalLink/></button>
        <div><h1>{maker.name}</h1>
          <strong><BadgeCheck/>Your shop is live</strong>
          <p>Customers near you can find it on Tibu.</p></div>
      </div>
      <div className="u-panel">
        <div className="u-between"><strong>My shop is available today</strong>
          <button className="u-switch" aria-label="My shop is available today" role="switch" aria-checked={available}
            onClick={()=>{toggle(!available);toast('Updated',()=>toggle(available));}}><span/></button></div>
        <p>Shows you in “Available today” on Home. Resets at midnight.</p>
      </div>
      <button className="u-primary" onClick={()=>open('Add a product')}><Plus/>Add a product</button>
      {rows([[MessageCircle,'Messages',null,2],[Pencil,'Edit business'],[Video,'Videos'],[Star,'Reviews',()=>go(4,{tab:2})]])}
    </div>
    <div><h2>Your shop in numbers</h2>
      <div className="u-stats">{[['Contacts',42],['WhatsApp taps',26],['Calls',16]].map(([label,value])=>
        <div key={label}><b>{value}</b><strong>{label}</strong><small>30 days</small></div>)}</div>
      <div className="u-between"><h2>Products</h2><button className="u-link" onClick={()=>go(4)}><Package/>View public page</button></div>
      <div className="u-rows">{items.filter(p=>p.maker===0).map(p=>
        <button key={p.id} onClick={()=>go(3,{product:p.id})}><Photo item={p}/><span>{p.name}<small>{formatPrice(p.price)}</small></span><ChevronRight/></button>)}</div>
    </div>
  </div>;
}
