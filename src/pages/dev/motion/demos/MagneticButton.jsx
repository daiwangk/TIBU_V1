import { useState } from 'react';
import usePointerMotion from '../hooks/usePointerMotion';

export default function MagneticButton(props) {
  const [on, set] = useState(false);
  const events = usePointerMotion(props);
  return <button {...events} onClick={() => set(!on)}><span className="lab-primary">{on ? 'Explore more' : 'Explore nearby'}</span></button>;
}
