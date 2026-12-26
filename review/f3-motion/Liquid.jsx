import { Heart } from 'lucide-react';

// Two opposite translations move the waterline, keeping the glyph stationary.
export default function Liquid({active}) {
  return <span className="s-liquid" aria-hidden="true" data-full={active}>
    <Heart/><span className="s-level"><Heart fill="currentColor"/></span>
  </span>;
}
