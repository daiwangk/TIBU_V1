import { useState } from 'react';
import Heart from '../Heart';
import { products } from '../examples';

export default function LiquidHeart() {
  const [saved, set] = useState(false);
  return <div className="lab-stack">
    <article className="lab-photo"><img src={products[0].photo} alt={products[0].name}/>
      <Heart name={products[0].name} saved={saved} toggle={() => set(!saved)}/></article>
    <span role="status">{saved ? 'Saved to favourites' : 'Tap the heart to save'}</span>
  </div>;
}
