import { Heart as HeartIcon } from 'lucide-react';

export default function Heart({ saved, toggle, name }) {
  return <button className="lab-heart lab-circle" aria-label={'Save ' + name}
    aria-pressed={saved} onClick={toggle}>
    <HeartIcon key={String(saved)} fill={saved ? 'currentColor' : 'none'} aria-hidden="true"/>
  </button>;
}
