import { useState } from 'react';
import { Image } from 'lucide-react';

/**
 * Reserved media with a fallback for missing or failed URLs.
 * The aspect ratio reserves space while the image loads.
 * Cover is the default. Marketplace CSS opts in via the existing wrapper
 * (card-media-inner, collection-art, business-banner-media or gallery track).
 * Keep the box independent of the decoded image and its intrinsic ratio.
 *
 * Aspect ratio is controlled via a Tailwind class on the parent or
 * one of the built-in `aspect` presets below.
 *
 * @param {{
 *   aspect?: '1/1' | '4/3' | '3/4' | '16/9',
 *   bg?: 'lavender' | 'blush' | 'lime' | 'mint',
 *   iconSize?: number,
 *   fallback?: React.ReactNode,
 *   className?: string,
 *   src?: string|null,
 *   alt?: string,
 *   eager?: boolean,
 *   fetchPriority?: 'high'|'low'|'auto',
 *   width?: number,
 *   height?: number,
 * }} props
 */
export default function ImagePlaceholder({
  aspect,
  bg,
  iconSize = 24,
  fallback,
  className = '',
  src,
  alt = '',
  eager,
  ...imageProps
}) {
  const [failed, setFailed] = useState(null);
  const bgClass = {
    lavender: 'bg-lavender',
    blush: 'bg-blush',
    lime: 'bg-lime',
    mint: 'bg-mint',
  }[bg] ?? 'bg-lavender';

  const aspectClass = {
    '1/1': 'aspect-square',
    '4/3': 'aspect-[4/3]',
    '3/4': 'aspect-[3/4]',
    '16/9': 'aspect-video',
  }[aspect] ?? 'aspect-square';

  return (
    <span className={`relative flex w-full items-center justify-center text-muted ${bgClass} ${aspectClass} ${className}`}>
      {src && failed !== src ? (
        <img
          key={src}
          src={src}
          alt={alt}
          className="absolute inset-0 size-full object-cover"
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          {...imageProps}
          onError={() => setFailed(src)}
        />
      ) : fallback ?? <Image size={iconSize} strokeWidth={1.75} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={!alt} />}
    </span>
  );
}
