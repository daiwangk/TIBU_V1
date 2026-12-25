import { useState } from 'react';
import { products } from '../examples';

export default function MaskReveal() {
  const [index, set] = useState(0);
  return <button className="lab-photo" onClick={() => set((index + 1) % products.length)} aria-label="Reveal next photo">
    <img className="lab-reveal" key={index} src={products[index].photo} alt={products[index].name}/>
  </button>;
}
