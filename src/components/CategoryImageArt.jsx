import { createElement } from 'react';
import { getCategoryIcon } from '../lib/categoryIcons';

/** Decorative artwork for missing or failed catalogue images. */
export default function CategoryImageArt({ categorySlug }) {
  return (
    <span className="category-image-art" data-category={categorySlug} aria-hidden="true">
      {createElement(getCategoryIcon(categorySlug), { size: 52, strokeWidth: 1.5 })}
    </span>
  );
}
