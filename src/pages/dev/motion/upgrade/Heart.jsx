import { Heart as Icon } from 'lucide-react';

export default function Heart({ui,entry,shop=false}) {
  const active=(shop ? ui.shops : ui.saved).includes(entry.id);
  return <button className="u-heart" aria-label={'Save '+entry.name} aria-pressed={active}
    onClick={()=>ui.heart(entry.id,shop)}><Icon fill={active?'currentColor':'none'}/></button>;
}
