import { useState } from 'react';
import Avatar from '../../../../components/ui/Avatar';
import { products } from '../examples';

export default function AvatarFan() {
  const [open, set] = useState(false);
  return <div className="lab-stack"><button className="lab-fan" aria-label="Meet the makers" aria-expanded={open} onClick={() => set(!open)}>
    {products.slice(0, 3).map(p => <span key={p.id}><Avatar name={p.maker} src={p.photo} size={48}/></span>)}
  </button>{open && <p>{products.slice(0, 3).map(p => p.maker).join(' · ')}</p>}</div>;
}
