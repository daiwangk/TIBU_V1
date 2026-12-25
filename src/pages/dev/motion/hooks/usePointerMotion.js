import { useEffect, useRef } from 'react';
import { clamp } from '../motion';

/** Animate the visual child only. Read geometry once per hover. */
export default function usePointerMotion({ quiet, bold, tilt }) {
  const motion = useRef({});
  useEffect(() => {
    const active = motion.current;
    return () => { cancelAnimationFrame(active.frame); active.animation?.cancel(); active.box = null; };
  }, [quiet, bold]);
  function move(e) {
    if (quiet || e.pointerType !== 'mouse') return;
    const m = motion.current;
    const target = e.currentTarget.firstElementChild;
    const box = m.box ??= e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - box.left - box.width / 2;
    const dy = e.clientY - box.top - box.height / 2;
    const speed = (e.clientX - (m.x ?? e.clientX)) / Math.max(1, e.timeStamp - (m.time ?? 0));
    m.time = e.timeStamp;
    m.x = e.clientX;
    const limit = bold ? 6 : 2;
    cancelAnimationFrame(m.frame);
    m.frame = requestAnimationFrame(() => {
      const transform = tilt ? 'perspective(500px) rotateY(' + clamp(speed * 4, limit / 2) + 'deg)'
        : 'translate(' + clamp(dx / 6, limit) + 'px,' + clamp(dy / 5, limit) + 'px)';
      m.animation?.cancel();
      m.animation = target.animate([{ transform }, { transform: tilt ? 'none' : transform }],
        { duration: 200, fill: 'forwards', easing: 'cubic-bezier(.2,0,0,1)' });
    });
  }
  function leave() {
    const m = motion.current;
    cancelAnimationFrame(m.frame);
    m.animation?.cancel();
    m.box = m.x = null;
  }
  return { onPointerMove: move, onPointerLeave: leave, onPointerCancel: leave };
}
