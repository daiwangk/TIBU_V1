import { useRef, useState } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import IconButton from './ui/IconButton';
import { setSurround } from '../lib/photoTransition';

const clamp = (value, max) => Math.max(-max, Math.min(max, value));
const limit = value => Math.min(4, Math.max(1, value));

/** The dialog owns Escape and focus return. Only the photo owns touch gestures. */
export default function ProductPhotoViewer({ src, alt }) {
  const photo = useRef(null);
  const fingers = useRef(new Map());
  const view = useRef({ scale: 1, x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [failed, fail] = useState(false);

  function apply(scale, x = 0, y = 0) {
    const img = photo.current;
    if (!img?.naturalWidth) return;
    const fit = Math.min(img.clientWidth / img.naturalWidth, img.clientHeight / img.naturalHeight);
    x = clamp(x, Math.max(0, img.naturalWidth * fit * scale - img.clientWidth) / 2);
    y = clamp(y, Math.max(0, img.naturalHeight * fit * scale - img.clientHeight) / 2);
    view.current = { scale, x, y };
    img.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    setZoom(scale);
  }

  function sample() {
    const [a, b] = fingers.current.values();
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.hypot(a.x - b.x, a.y - b.y) } : a;
  }

  function track(event) {
    const points = fingers.current;
    const id = event.pointerId;
    if (event.type === 'pointerdown') {
      if (points.size === 2) return;
      event.currentTarget.setPointerCapture(id);
    } else if (!points.has(id)) return;
    const start = sample();
    points.set(id, { x: event.clientX, y: event.clientY });
    if (event.type === 'pointerdown') return;
    const end = sample();
    const { scale, x, y } = view.current;
    const next = start.gap ? limit(scale * end.gap / start.gap) : scale;
    const box = event.currentTarget.getBoundingClientRect();
    const pan = (value, a, b, centre) => b - centre - (a - centre - value) * next / scale;
    apply(next, pan(x, start.x, end.x, box.left + box.width / 2),
      pan(y, start.y, end.y, box.top + box.height / 2));
  }

  function release(event) { fingers.current.delete(event.pointerId); }

  function key(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const { scale, x, y } = view.current;
    const delta = { ArrowUp: [0, 32], ArrowDown: [0, -32], ArrowLeft: [32, 0], ArrowRight: [-32, 0] }[event.key];
    if (delta) apply(scale, x + delta[0], y + delta[1]);
    else if (['+', '=', '-', '0'].includes(event.key)) apply(event.key === '0' ? 1 : limit(scale + (event.key === '-' ? -.5 : .5)));
    else return;
    event.preventDefault();
  }

  if (failed) return <div role="alert" className="p-4">Couldn’t load the photo. <button className="min-h-11 underline" onClick={() => fail(false)}>Try again</button></div>;
  return (
    <div className="px-screen pb-4">
      <div role="group" tabIndex={0} className="zoom-stage control-focus" aria-label="Photo. Plus and minus zoom, arrows pan, zero resets."
        onKeyDown={key} onPointerDown={track} onPointerMove={track} onPointerCancel={release}
        onPointerUp={release} onLostPointerCapture={release}>
        <img src={src} alt={alt} ref={photo} draggable={false} onError={() => fail(true)}
          onLoad={e => setSurround(e.currentTarget)} className="size-full object-contain pointer-events-none" />
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <IconButton label="Zoom out" disabled={zoom <= 1} onClick={() => apply(limit(zoom - .5))}><Minus /></IconButton>
        <output className="min-w-14 text-center">{Math.round(zoom * 100)}%</output>
        <IconButton label="Zoom in" disabled={zoom >= 4} onClick={() => apply(limit(zoom + .5))}><Plus /></IconButton>
        <IconButton label="Reset photo" onClick={() => apply(1)}><RotateCcw /></IconButton>
      </div>
    </div>
  );
}
