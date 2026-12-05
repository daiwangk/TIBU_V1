import { createElement } from 'react';
import { getCategoryIcon } from '../../lib/categoryIcons';

/** Decorative artwork for missing or failed Home card images. */
export default function HomeCardImageFallback({ categorySlug }) {
  return (
    <span className="home-card-placeholder" data-category={categorySlug} aria-hidden="true">
      {createElement(getCategoryIcon(categorySlug), { size: 52, strokeWidth: 1.5 })}
    </span>
  );
}
