import { selection } from './cardPress';

// Never fetch an image for motion. Reuse the decoded bitmap and ignore opaque
// cross-origin colours. The gallery's CSS surface remains the neutral fallback.
export function setSurround(img) {
  const surface = img.parentElement;
  surface.style.removeProperty('--photo-tone');
  if (!img.naturalWidth) return;
  try {
    const sample = document.createElement('canvas');
    sample.width = sample.height = 1;
    const ctx = sample.getContext('2d');
    ctx.drawImage(img, 0, 0, 1, 1);
    const [r, g, b, alpha] = ctx.getImageData(0, 0, 1, 1).data;
    if (alpha) surface.style.setProperty('--photo-tone', `rgb(${r} ${g} ${b})`);
  } catch { /* Tainted canvas or unsupported API. */ }
}

let flight;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function visible(r) {
  return r && r.width > 0 && Math.abs(r.width - r.height) < 2 &&
    r.left >= 0 && r.right <= innerWidth + .5 && r.bottom > 0 && r.top < innerHeight;
}

function carry(img, from, target) {
  flight?.stop();
  const to = target.getBoundingClientRect();
  if (!visible(from) || !visible(to) || reduced() || !target.animate || !img.naturalWidth) return;
  const canvas = document.createElement('canvas');
  const side = Math.min(1024, Math.round(Math.max(from.width, to.width) * devicePixelRatio));
  canvas.width = canvas.height = side;
  canvas.className = 'photo-transfer';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const ratio = side / Math.max(img.naturalWidth, img.naturalHeight);
  const w = img.naturalWidth * ratio, h = img.naturalHeight * ratio;
  ctx.drawImage(img, (side - w) / 2, (side - h) / 2, w, h);
  const place = rect => `translate(${rect.x}px,${rect.y}px) scale(${rect.width / side})`;
  canvas.style.transform = place(to);
  document.body.append(canvas);
  const css = getComputedStyle(target);
  const player = canvas.animate([{ transform: place(from) }, { transform: place(to) }], {
    duration: parseFloat(css.getPropertyValue('--motion-slow')) || 300,
    easing: css.getPropertyValue('--ease-ui').trim() || 'ease-out',
  });
  const controller = new AbortController();
  const options = { signal: controller.signal, passive: true };
  const y = scrollY;
  function stop() {
    controller.abort();
    canvas.remove();
    player.cancel();
    if (flight?.canvas === canvas) flight = null;
  }
  flight = { canvas, stop };
  player.finished.then(stop, stop);
  for (const event of ['resize', 'pointerdown', 'keydown', 'orientationchange', 'pagehide']) {
    window.addEventListener(event, stop, options);
  }
  window.visualViewport?.addEventListener('resize', stop, options);
  window.addEventListener('scroll', () => { if (scrollY !== y) stop(); }, options);
}

// Both rectangles are in viewport coordinates. A cold deep link, missing
// photograph or late response must never block the normal gallery.
export function connectPhoto(track) {
  const image = track?.querySelector('[data-current=true] img');
  if (!image || selection.link !== location.href || reduced()) return;
  const { link, source, url, time } = selection;
  function enter() {
    if (image.currentSrc === url && performance.now() - time < 750) carry(image, source, image);
  }
  if (image.complete) enter();
  else image.addEventListener('load', enter, { once: true });
  return () => {
    image.removeEventListener('load', enter);
    const from = (flight?.canvas || image).getBoundingClientRect();
    flight?.stop();
    if (reduced() || !visible(from) || image.currentSrc !== url) return;
    // React restores layout and horizontal rail offsets before the next paint.
    requestAnimationFrame(() => {
      if (location.href === link || selection.link !== link) return;
      const card = [...document.querySelectorAll('a.product-link')].find(el =>
        el.href === link && visible(el.querySelector('.product-media')?.getBoundingClientRect()));
      const target = card?.querySelector('.product-media img');
      if (target && target.src === image.src) carry(image, from, target);
    });
  };
}
