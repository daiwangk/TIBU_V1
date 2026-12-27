import { lazy, Suspense, useLayoutEffect, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import { useReducedMotion } from '../lib/useReducedMotion';
import IconButton from './ui/IconButton';
import ImagePlaceholder from './ui/ImagePlaceholder';

import Dialog from './ui/Dialog';
import { connectPhoto, setSurround } from '../lib/photoTransition';

const ProductPhotoViewer = lazy(() => import('./ProductPhotoViewer'));

/** Full-width scroll-snap slides with keyboard navigation and labelled thumbnails. */
export default function ImageGallery({ images, name = 'Product', className = '', imageFallback }) {
  const [index, setIndex] = useState(0);
  const scroller = useRef(null);
  const destination = useRef(null);
  const reduceMotion = useReducedMotion();
  const count = images?.length ?? 0;
  const current = Math.min(index, count - 1);
  const multiple = count > 1;
  const [viewer, show] = useState(null);
  const first = images?.[0]?.url;
  useLayoutEffect(() => connectPhoto(scroller.current), [first]);

  useEffect(() => {
    const viewport = scroller.current;
    if (!multiple || !viewport) return;

    function syncIndex() {
      const { scrollLeft, clientWidth } = viewport;
      if (clientWidth > 0) setIndex(Math.max(0, Math.min(count - 1, Math.round(scrollLeft / clientWidth))));
    }

    if (!('IntersectionObserver' in window)) {
      viewport.addEventListener('scroll', syncIndex, { passive: true });
      return () => viewport.removeEventListener('scroll', syncIndex);
    }

    const observer = new IntersectionObserver(syncIndex, { root: viewport, threshold: 0.51 });
    for (const slide of viewport.children) observer.observe(slide);
    return () => observer.disconnect();
  }, [count, images, multiple]);

  // A second keyboard action may arrive before the first slide is halfway across.
  useEffect(() => {
    const viewport = scroller.current;
    if (!viewport || !multiple) return;
    const clear = () => { destination.current = null; };
    const events = ['pointerdown', 'pointercancel', 'wheel', 'scrollend'];
    for (const type of events) viewport.addEventListener(type, clear, { passive: true });
    return () => {
      clear();
      for (const type of events) viewport.removeEventListener(type, clear);
    };
  }, [multiple, first]);

  if (!count) {
    return <div className={`gallery-frame aspect-square overflow-hidden rounded-card ${className}`}><ImagePlaceholder fallback={imageFallback} /></div>;
  }

  function goTo(index) {
    const viewport = scroller.current;
    if (index < 0 || index >= count || !viewport) return;
    const left = viewport.clientWidth * index;
    destination.current = 'onscrollend' in viewport && left !== viewport.scrollLeft ? index : null;
    viewport.scrollTo({ left, behavior: reduceMotion ? 'instant' : 'smooth' });
  }

  function onKeyDown(event) {
    const from = destination.current ?? current;
    const targets = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: count - 1 };
    if (!Object.hasOwn(targets, event.key)) return;
    event.preventDefault();
    goTo(targets[event.key]);
  }

  const arrow = 'absolute top-1/2 -translate-y-1/2 rounded-full bg-surface/95 shadow-sm';

  return (
    <div className={className}>
      <div className="gallery-frame relative aspect-square rounded-card bg-surface">
        <div
          ref={scroller}
          role="group"
          aria-label={`${name} images`}
          tabIndex={multiple ? 0 : undefined}
          onKeyDown={multiple ? onKeyDown : undefined}
          className="gallery-track flex h-full snap-x snap-mandatory overflow-x-auto rounded-card no-scrollbar focus-visible:ring-2 focus-visible:ring-primary"
        >
          {images.map((image, i) => (
            <div key={`${image.id ?? image.url}-${i}`} data-current={i === current} className="relative aspect-square w-full shrink-0 snap-start">
              <ImagePlaceholder
                onLoad={e => setSurround(e.currentTarget)}
                src={image.url}
                alt={image.alt || `${name} — image ${i + 1}`}
                width={1200}
                height={1200}
                eager={i === 0}
                fetchPriority={i === 0 ? 'high' : 'low'}
                fallback={imageFallback}
              />
            </div>
          ))}
        </div>
        <IconButton label="Enlarge photo" className="absolute right-2 top-2 rounded-full bg-surface/95 shadow-sm"
          onClick={() => show(images[current])}>
          <Maximize2 size={18} aria-hidden="true" />
        </IconButton>
        {viewer && (
          <Dialog title="Product photo" open onClose={() => show(null)}>
            <Suspense fallback={<p role="status" className="p-4">Loading photo…</p>}>
              <ProductPhotoViewer src={viewer.url} alt={viewer.alt || name} />
            </Suspense>
          </Dialog>
        )}
        {multiple && (
          <>
            <IconButton label="Previous image" className={`${arrow} left-2`} onClick={() => goTo(current - 1)} disabled={current === 0}>
              <ChevronLeft className="size-icon-md" strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
            <IconButton label="Next image" className={`${arrow} right-2`} onClick={() => goTo(current + 1)} disabled={current === count - 1}>
              <ChevronRight className="size-icon-md" strokeWidth={1.75} aria-hidden="true" />
            </IconButton>
            <p aria-live="polite" className="sr-only">Image {current + 1} of {count}</p>
          </>
        )}
      </div>
      {multiple && (
        <div role="group" aria-label="Image thumbnails" className="gallery-thumbnails mt-2 flex gap-2 overflow-x-auto p-1">
          {images.map((image, i) => (
            <IconButton
              key={`${image.id ?? image.url}-${i}`}
              label={`Show image ${i + 1} of ${count}`}
              aria-current={i === current ? 'true' : undefined}
              onClick={() => goTo(i)}
              className="relative size-11 shrink-0 overflow-hidden ring-1 ring-border aria-[current=true]:ring-2 aria-[current=true]:ring-primary"
            >
              <ImagePlaceholder src={image.url} alt="" fetchPriority="low" width={56} height={56} iconSize={16} />
            </IconButton>
          ))}
        </div>
      )}
    </div>
  );
}
