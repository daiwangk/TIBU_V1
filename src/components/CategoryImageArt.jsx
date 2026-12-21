import { lazy, Suspense } from 'react';

const CategoryFallback = lazy(() => import('./CategoryFallback'));

/** Decorative artwork for missing or failed catalogue images. */
export default function CategoryImageArt({ categorySlug }) {
  return (
    <span className="category-image-art" data-category={categorySlug} aria-hidden="true">
      <Suspense fallback={null}>
        <CategoryFallback slug={categorySlug} />
      </Suspense>
    </span>
  );
}
