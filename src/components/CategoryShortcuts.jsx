import { Link } from 'react-router-dom';
import HorizontalScroller from './HorizontalScroller';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import { useCategories } from '../queries/catalog';
import { getCategoryIcon } from '../lib/categoryIcons';

const SKELETON_COUNT = 6;

/**
 * Top-level category shortcuts (parentSlug === null) as round pastel tiles.
 * Renders loading, error and empty states for the category query.
 */
export default function CategoryShortcuts() {
  const { data, isPending, isError, refetch } = useCategories();

  if (isPending) {
    return (
      <section aria-label="Categories" aria-busy="true" className="w-full min-w-0">
        <HorizontalScroller className="category-shortcuts py-1">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="category-tile-skeleton"
            >
              <span className="category-disc-skeleton" />
              <span className="category-label-skeleton" />
            </div>
          ))}
        </HorizontalScroller>
      </section>
    );
  }

  if (isError) {
    return (
      <ErrorState message="We couldn't load categories." onRetry={() => refetch()} />
    );
  }

  const topLevel = (data ?? []).filter((c) => c.parentSlug === null);
  if (topLevel.length === 0) {
    return (
      <EmptyState className="home-empty" title="No categories available" text="Explore local finds while we get these ready." action={{ label: 'Search', to: '/search' }} />
    );
  }

  return (
    <section aria-label="Categories" className="w-full min-w-0">
      <HorizontalScroller className="category-shortcuts py-1">
        {topLevel.map((cat) => {
          const Icon = getCategoryIcon(cat.slug);
          return (
            <Link
              key={cat.slug}
              to={`/category/${cat.slug}`}
              className="category-tile"
            >
              <span className="category-disc">
                <Icon size={28} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <span className="category-label">
                {cat.name}
              </span>
            </Link>
          );
        })}
      </HorizontalScroller>
    </section>
  );
}
