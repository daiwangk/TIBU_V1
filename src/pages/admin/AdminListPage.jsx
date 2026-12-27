import { Link } from 'react-router-dom';
import StateArt from '../../components/decor/StateArt';
import './admin.css';
import { useId, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import Skeleton from '../../components/ui/Skeleton';
import Tabs from '../../components/ui/Tabs';
import { useApplications, useUnreadApplications } from '../../queries/admin';
import { useGrievanceConfig } from '../../queries/grievance';
import { ADMIN_TABS, groupByStatus, parseStatusParam } from './adminModel';
import ApplicationRow from './ApplicationRow';

/** /admin — seller applications in four tabs (?status=), counted from one list of every status. */
export default function AdminListPage() {
  const [params, setParams] = useSearchParams();
  const tabsId = useId();
  const status = parseStatusParam(params.get('status'));
  const { data: unread, isError: unreadError } = useUnreadApplications();
  const { data: result, isLoading, isError, error, refetch } = useApplications();
  const data = isError ? undefined : result;
  const { data: grievance } = useGrievanceConfig();
  const groups = useMemo(() => groupByStatus(data), [data]);

  const tab = ADMIN_TABS.find((t) => t.status === status);
  const items = ADMIN_TABS.map((t) => ({
    value: t.status,
    label: data ? `${t.label} (${groups[t.status].length})` : t.label,
  }));
  const [search, setSearch] = useState('');
  const query = search.trim().toLowerCase();
  const rows = groups[status].filter(row => [row.name, row.locality, row.categoryName, row.ownerName]
    .some(value => (value ?? '').toLowerCase().includes(query)));
  const showError = isError && data === undefined;

  return (
    <div className="admin-work min-h-svh bg-bg">
      <PageHeader title="Admin" fallbackTo="/profile" actions={grievance
        ? <Button to="/admin/complaints" variant="secondary">Complaints</Button> : undefined} />
      <div className="mx-auto grid w-full max-w-5xl items-center gap-4 px-screen py-5 md:grid-cols-2">
        <div>
          <h2 className="admin-title">Shop applications</h2>
          <p className="mt-1 text-sm text-body" role="status">{data && `${groups.pending.length} pending review`}</p>
          <Link to="/notifications" className="control-focus inline-flex min-h-11 items-center gap-2 font-semibold text-primary">
            Notifications
            {!unreadError && unread != null && <span className="rounded-full bg-lavender px-3 py-1 text-sm" role="status">{unread} unread application alerts</span>}
          </Link>
        </div>
        <input type="search" aria-label="Search applications" placeholder="Shop, seller, category or area"
          className="control-focus min-h-12 min-w-0 rounded-card border border-border bg-surface px-4"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>
      <Tabs
        id={tabsId}
        label="Application status"
        value={status}
        onChange={(value) => { setSearch(''); setParams({ status: value }, { replace: true }); }}
        items={items}
        className="admin-status-tabs mx-auto w-full lg:max-w-5xl px-screen"
      />
      <main className="mx-auto w-full lg:max-w-5xl">
        <section id={`${tabsId}-panel-${status}`} role="tabpanel" aria-labelledby={`${tabsId}-tab-${status}`} className="px-screen pt-4 pb-10" tabIndex={0}>
          {isLoading && (
            <div className="flex flex-col gap-3" role="status" aria-label="Loading">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          )}
          {showError && <ErrorState error={error} onRetry={() => refetch()} />}
          {!isLoading && !showError && rows.length === 0 && (
            <EmptyState illustration={<StateArt kind="results" />} title={query ? 'No matching applications' : tab.emptyTitle} text={query ? 'Try another shop name or area.' : tab.emptyText}
              action={query ? { label: 'Clear search', onClick: () => setSearch('') } : undefined} />
          )}
          {data && rows.length > 0 && (
            <ul className="overflow-hidden rounded-card border border-border bg-surface">
              {rows.map((row) => (
                <ApplicationRow key={row.businessId} row={row} />
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
