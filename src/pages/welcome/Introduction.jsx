import { useLayoutEffect, useRef, useState } from 'react';
import mark from '../../assets/logo.png';
import desserts from '../../assets/onboarding/desserts.webp';
import handmade from '../../assets/onboarding/handmade.webp';
import fashion from '../../assets/onboarding/fashion.webp';
import './welcome.css';

const pages = [
  ['Desserts', 'Discover homegrown brands near you', desserts],
  ['Handmade', 'Get in touch with businesses instantly', handmade],
  ['Fashion', 'Grow your homegrown business with TIBU', fashion],
];

export default function Introduction() {
  const modal = useRef(null);
  const start = useRef(null);
  const [index, setIndex] = useState(-1);
  const page = pages[index];
  useLayoutEffect(() => {
    const node = modal.current;
    document.getElementById('root')?.classList.remove('intro');
    // Never steal focus from someone who started browsing during a slow load.
    if (window.scrollY || document.activeElement !== document.body || document.querySelector('dialog[open]')) return;
    node.showModal();
    return () => node.close();
  }, []);
  function finish() {
    try { localStorage.setItem('tibu.welcome.v1', 'done'); } catch { /* Storage can be revoked mid-visit. */ }
    modal.current.close();
    document.querySelector('.hero-action')?.focus({ preventScroll: true });
  }
  function move(to) {
    if (to >= pages.length) return finish();
    setIndex(Math.max(-1, to));
    modal.current.scrollTop = 0;
    modal.current.querySelector('.welcome-next')?.focus({ preventScroll: true });
  }
  return (
    <dialog ref={modal} aria-label="Welcome to TIBU" className="welcome-dialog"
      onCancel={finish}
      onKeyDown={e => {
        if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
        if (e.key === 'ArrowRight') move(index + 1);
        if (e.key === 'ArrowLeft') move(index - 1);
      }}
      onTouchStart={e => {
        const t = e.touches[0];
        start.current = e.touches.length === 1 && t.clientX > 30 && t.clientX < window.innerWidth - 30 ? t : null;
      }}
      onTouchCancel={() => { start.current = null; }}
      onTouchEnd={e => {
        const from = start.current;
        start.current = null;
        if (!from || e.touches.length) return;
        const dx = e.changedTouches[0].clientX - from.clientX;
        const dy = e.changedTouches[0].clientY - from.clientY;
        if (Math.abs(dx) > Math.max(52, 2 * Math.abs(dy))) move(index + (dx < 0 ? 1 : -1));
      }}>
      <div className="welcome-inner">
        <div aria-live="polite" aria-atomic="true" className="welcome-scene">
          {page ? <section key={index}>
            <h2>{page[0]}</h2>
            <img width="248" height="272" src={page[2]} alt="" />
            <p>{page[1]}</p>
          </section> : <div className="welcome-mark">
            <span className="welcome-symbol" aria-hidden="true">
              <img alt="" src={mark} />
              <svg viewBox="0 0 654 654"><circle r="29" fill="currentColor" /></svg>
            </span>
            <strong>TIBU</strong>
            <p>Find Homegrown Businesses<br />Around You</p>
          </div>}
        </div>
        {page && <div className="welcome-dots">
          {pages.map(([title], i) => <button key={title} type="button" className="control-focus"
            aria-label={title} aria-pressed={i === index} onClick={() => move(i)}><span /></button>)}
        </div>}
        <button type="button" className="welcome-next control-focus" onClick={() => move(index + 1)}>
          {index === 2 ? 'Get started' : 'Next'}
        </button>
        <button type="button" className="welcome-skip control-focus" onClick={finish}>Skip</button>
      </div>
    </dialog>
  );
}
