import SectionHeader from '../../components/SectionHeader';
import HorizontalScroller from '../../components/HorizontalScroller';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';

/**
 * A Home row: SectionHeader + horizontal scroller with the 4 data states.
 * "See all" is only shown once there is data to view.
 *
 * @template T
 * @param {{
 *   title: string,
 *   icon?: React.ReactNode,
 *   subtitle?: string,
 *   className?: string,
 *   viewAllTo?: string,
 *   kind?: 'products' | 'businesses',
 *   query: { data?: T[], isPending: boolean, isError: boolean, refetch: () => unknown },
 *   skeleton: React.ReactNode,
 *   errorMessage: string,
 *   empty?: { icon: React.ReactNode, title: string, text?: string, action?: { label: string, to?: string, onClick?: () => void } },
 *   renderItem: (item: T) => React.ReactNode,
 * }} props
 */
export default function HomeSection({
  title,
  icon,
  subtitle,
  className = '',
  viewAllTo,
  kind = 'products',
  query,
  skeleton,
  errorMessage,
  empty,
  renderItem,
}) {
  const { data, isPending, isError, refetch } = query;
  const hasData = !isPending && !isError && (data?.length ?? 0) > 0;

  let body;
  if (isError) {
    body = <ErrorState message={errorMessage} onRetry={refetch} />;
  } else if (isPending || hasData) {
    body = (
      <HorizontalScroller className="home-row py-1" kind={kind} busy={isPending || undefined}>
        {isPending ? <><span className="sr-only">Loading {title}</span>{skeleton}</> : data.map(renderItem)}
      </HorizontalScroller>
    );
  } else {
    body = <EmptyState {...empty} className="home-empty" />;
  }

  return (
    <section aria-label={title} className={`home-section ${className}`}>
      <SectionHeader title={title} icon={icon} subtitle={subtitle} viewAllTo={hasData ? viewAllTo : undefined} />
      {body}
    </section>
  );
}
