import { useState } from 'react';
import usePointerMotion from '../hooks/usePointerMotion';
import { products } from '../examples';

export default function VelocityTilt(props) {
  const [i, set] = useState(0);
  const events = usePointerMotion({ ...props, tilt: true });
  return <button {...events} onClick={() => set((i + 1) % products.length)} aria-label="Next listing">
    <img className="lab-photo" src={products[i].photo} alt={products[i].name}/></button>;
}
