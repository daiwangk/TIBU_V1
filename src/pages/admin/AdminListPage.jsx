import StateArt from '../../components/decor/StateArt';
import './admin.css';
import { useId, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../../components/ui/EmptyState';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import Skeleton from '../../components/ui/Skeleton';
import Tabs from '../../components/ui/Tabs';
import { useApplications } from '../../queries/admin';
import { useGrievanceConfig } from '../../queries/grievance';
import { ADMIN_TABS, groupByStatus, parseStatusParam } from './adminModel';
import ApplicationRow from './ApplicationRow';

/** /admin — seller applications in four tabs (?status=), counted from one list of every status. */
export default function AdminListPage() {
  const [params, setParams] = useSearchParams();
  const tabsId = useId();
  const status = parseStatusParam(params.get('status'));
  const { data, isLoading, isError, error, refetch } = useApplications();
  const { data: grievance } = useGrievanceConfig();
  const groups = useMemo(() => groupByStatus(data), [data]);

  const tab = ADMIN_TABS.find((t) => t.status === status);
  const items = ADMIN_TABS.map((t) => ({
    value: t.status,
    label: data ? `${t.label} (${groups[t.status].length})` : t.label,
  }));
  const rows = groups[status];
  const showError = isError && data === undefined;

  return (
    <div className="min-h-svh bg-bg">
      <PageHeader title="Admin" fallbackTo="/profile" actions={grievance
        ? <Button to="/admin/complaints" variant="secondary">Complaints</Button> : undefined} />
      <Tabs
        id={tabsId}
        label="Application status"
        value={status}
        onChange={(value) => setParams({ status: value }, { replace: true })}
        items={items}
        className="admin-status-tabs mx-auto w-full lg:max-w-4xl px-screen"
      />
      <main className="mx-auto w-full lg:max-w-4xl">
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
            <EmptyState illustration={<StateArt kind="results" />} title={tab.emptyTitle} text={tab.emptyText} />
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
