import Skeleton from '../../components/ui/Skeleton';
import SearchResultsSkeleton from '../search/SearchResultsSkeleton';

/** Loading skeleton for the category page — chips + card grid. */
export default function CategorySkeleton({ tab }) {
  return (
    <div className="flex min-w-0 flex-col gap-4 pb-8">
      {/* Sub-category chips skeleton */}
      <div className="flex gap-2 overflow-hidden px-screen" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} variant="rect" className="h-9 w-20 rounded-full flex-shrink-0" />
        ))}
      </div>

      {/* Tab toggle skeleton */}
      <div className="flex min-w-0 gap-2 overflow-hidden px-screen" aria-hidden="true">
        <Skeleton variant="rect" className="h-9 w-28 rounded-full flex-shrink-0" />
        <Skeleton variant="rect" className="h-9 w-28 rounded-full flex-shrink-0" />
      </div>

      {/* Filters row skeleton */}
      <div className="flex gap-2 overflow-hidden px-screen" aria-hidden="true">
        <Skeleton variant="rect" className="h-9 w-24 rounded-full flex-shrink-0" />
        <Skeleton variant="rect" className="h-9 w-28 flex-shrink-0" />
        <Skeleton variant="rect" className="h-9 w-28 flex-shrink-0" />
      </div>

      <SearchResultsSkeleton tab={tab} />
    </div>
  );
}
