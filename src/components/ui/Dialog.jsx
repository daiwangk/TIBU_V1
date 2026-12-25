import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import IconButton from './IconButton';

let openDialogs = 0;

/** Keep the panel within the area above the on-screen keyboard. */
function fitVisualViewport(dialog) {
  const viewport = window.visualViewport;
  if (!viewport) return;

  function fit() {
    if (viewport.scale !== 1) return;
    dialog.style.setProperty('--dialog-height', `${viewport.height}px`);
    dialog.style.setProperty('--dialog-top', `${viewport.offsetTop}px`);
  }

  function resize() {
    fit();
    const input = document.activeElement;
    if (dialog.contains(input) && input.matches('input, textarea, [contenteditable]')) {
      input.scrollIntoView({ block: 'nearest' });
    }
  }

  fit();
  viewport.addEventListener('resize', resize);
  viewport.addEventListener('scroll', fit);
  return () => {
    viewport.removeEventListener('resize', resize);
    viewport.removeEventListener('scroll', fit);
  };
}

/**
 * Responsive modal frame. The native top layer handles focus containment and
 * platform close requests (Escape and Android Back).
 *
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   title: string,
 *   children: React.ReactNode,
 *   footer?: React.ReactNode,
 *   busy?: boolean,
 * }} props
 */
export default function Dialog({ open, onClose, title, children, footer, busy = false }) {
  const dialogRef = useRef(null);
  const { key } = useLocation();
  const routeRef = useRef(key);
  const closeOnNavigation = useEffectEvent(onClose);

  useLayoutEffect(() => {
    const routeChanged = routeRef.current !== key;
    routeRef.current = key;
    if (!open) return;
    if (routeChanged) {
      closeOnNavigation();
      return;
    }

    const dialog = dialogRef.current;
    const opener = document.activeElement;
    const root = document.documentElement;
    const box = opener?.getBoundingClientRect();
    if (box?.width && opener !== document.body) {
      const x = (box.left + box.width / 2) / innerWidth;
      const y = (box.top + box.height / 2) / innerHeight;
      dialog.dataset.origin = x < .35 ? 'left' : x > .65 ? 'right' : 'center';
      dialog.dataset.edge = y < .5 ? 'top' : 'bottom';
    } else {
      delete dialog.dataset.origin;
      delete dialog.dataset.edge;
    }
    dialog.showModal();
    dialog.firstElementChild.focus({ preventScroll: true });
    if (++openDialogs === 1) root.classList.add('dialog-scroll-lock');
    const releaseViewport = fitVisualViewport(dialog);

    return () => {
      releaseViewport?.();
      dialog.close();
      if (--openDialogs === 0) root.classList.remove('dialog-scroll-lock');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, key]);

  function dismiss(event) {
    if (event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!busy || !event.cancelable) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      closedby="closerequest"
      className="app-dialog"
      onCancel={dismiss}
      onClick={dismiss}
    >
      <div tabIndex={-1} className="app-dialog-panel">
        <div className="app-dialog-header">
          <h2>{title}</h2>
          <IconButton label="Close dialog" onClick={onClose} disabled={busy}>
            <X size={20} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        </div>
        <div className="app-dialog-body">
          {children}
        </div>
        {footer}
      </div>
    </dialog>
  );
}
