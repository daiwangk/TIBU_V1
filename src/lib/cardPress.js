// Native links retain keyboard, long-press and modified click semantics.
// Track only the current pointer. Never capture it or prevent native scrolling.
let origin;
export const selection = {};
export const cardPress = {
  onPointerDown(e) {
    origin = e.isPrimary ? { clientX: e.clientX, clientY: e.clientY } : null;
  },
  onPointerMove(e) {
    if (origin && Math.hypot(e.clientX - origin.clientX, e.clientY - origin.clientY) > 8) origin = false;
  },
  onPointerCancel() { origin = false; },
  onClick(e) {
    if (origin === false && e.detail) e.preventDefault();
    origin = null;
    if (!e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      const photo = e.currentTarget.querySelector('.product-media img');
      if (photo) {
        selection.source = photo.getBoundingClientRect();
        selection.url = photo.currentSrc;
        selection.link = e.currentTarget.href;
        selection.time = performance.now();
      }
    }
  },
};
