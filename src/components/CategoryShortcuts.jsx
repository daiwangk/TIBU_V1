import { Link } from 'react-router-dom';
import HorizontalScroller from './HorizontalScroller';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import { useCategories } from '../queries/catalog';
import { homeCategories } from '../assets/categories';
import CategoryArt from './CategoryArt';

const SKELETON_COUNT = 6;

// Remember the last tile opened when the shopper returns with Back.
let lastOpened;
function rememberTile(event) {
  if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    lastOpened = event.currentTarget.dataset.tint;
  }
}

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

  const tiles = homeCategories(data ?? []);
  if (tiles.length === 0) {
    return (
      <EmptyState className="home-empty" title="No categories available" text="Explore local finds while we get these ready." action={{ label: 'Search', to: '/search' }} />
    );
  }

  return (
    <section aria-label="Categories" className="w-full min-w-0">
      <HorizontalScroller className="category-shortcuts py-1">
        {tiles.map(({ slug, name }) => (
          <Link key={slug} to={`/category/${slug}`} className="category-tile"
            onClick={rememberTile} data-tint={slug} data-selected={slug === lastOpened || undefined}>
            <span className="category-disc">
              <CategoryArt slug={slug} />
            </span>
            <span className="category-label">{name}</span>
          </Link>
        ))}
      </HorizontalScroller>
    </section>
  );
}
