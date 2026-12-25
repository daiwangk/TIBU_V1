import { useState } from 'react';
import Skeleton from '../../../../components/ui/Skeleton';
import { products } from '../examples';

export default function SkeletonHandoff() {
  const [ready, set] = useState(false);
  return <div className="lab-stack">
    <div className="lab-photo" aria-busy={!ready}>
      {ready ? <img className="lab-in" src={products[1].photo} alt={products[1].name}/> : <Skeleton variant="rect"/>}
    </div>
    <button onClick={() => set(!ready)}>{ready ? 'Show skeleton' : 'Show content'}</button>
  </div>;
}
