import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import PageHeader from '../../components/ui/PageHeader';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import { useComplaints, useGrievanceConfig } from '../../queries/grievance';
import ComplaintReview from './ComplaintReview';
import { complaintDate, REASONS, STATUSES } from './complaintModel';

export default function ComplaintsPage({ admin = false }) {
  const [status, setStatus] = useState('');
  const [targetType, setTargetType] = useState('');
  const config = useGrievanceConfig();
  const list = useComplaints({ admin, status, targetType, enabled: Boolean(config.data) });
  const items = list.data?.pages.flat() ?? [];
  const error = config.error || list.error;
  const retry = config.error ? config.refetch : list.refetch;
  if (config.data === null) return <Navigate to={admin ? '/admin' : '/grievance-redressal'} replace />;

  return (
    <div className="min-h-svh bg-bg">
      <PageHeader title={admin ? 'Complaints' : 'My complaints'} fallbackTo={admin ? '/admin' : '/grievance-redressal'} />
      <main className={`mx-auto flex w-full flex-col gap-5 px-screen py-6 ${admin ? 'max-w-6xl' : 'max-w-3xl'}`}>
        {admin && config.data && (
          <div className="grid gap-3 rounded-card-lg bg-lavender p-4 sm:grid-cols-2">
            <Select id="status-filter" label="Status" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </Select>
            <Select id="target-filter" label="Reported item" value={targetType} onChange={(event) => setTargetType(event.target.value)}>
              <option value="">All item types</option>
              <option value="product">Product</option>
              <option value="business">Business</option>
              <option value="thread">Message thread</option>
            </Select>
          </div>
        )}
        {(config.isPending || (config.data && list.isPending)) && <div role="status" aria-label="Loading complaints" className="grid gap-4"><Skeleton className="h-32" /><Skeleton className="h-32" /></div>}
        {error && <ErrorState error={error} onRetry={retry} />}
        {!error && list.isSuccess && items.length === 0 && <EmptyState title="No complaints to show" text={admin
          ? 'Try a different status or item type to see other reports.'
          : 'Reports you submit will appear here with their status.'} />}
        <ul className={admin ? 'grid items-start gap-4 lg:grid-cols-2' : 'grid gap-4'}>
          {items.map((item) => (
            <li key={item.id} className="flex min-w-0 flex-col gap-3 rounded-card-lg border border-border bg-surface p-5 shadow-soft">
              <h2 className="flex flex-wrap items-center justify-between gap-2 font-heading text-lg font-bold text-ink">
                {REASONS[item.reason]} <span className="rounded-full bg-lavender px-3 py-2 text-sm text-primary">{STATUSES[item.status]}</span>
              </h2>
              <p className="break-all text-sm text-muted">{item.id}</p>
              <p className="text-sm text-muted">{item.targetType} · {complaintDate(item.createdAt)}</p>
              {item.resolvedAt && <p className="text-sm text-muted">Closed {complaintDate(item.resolvedAt)}</p>}
              {admin ? <ComplaintReview item={item} /> : item.reply && <p className="whitespace-pre-wrap break-words rounded-field bg-bg p-4 text-body">{item.reply}</p>}
            </li>
          ))}
        </ul>
        {list.hasNextPage && <Button variant="secondary" loading={list.isFetchingNextPage}
          onClick={() => list.fetchNextPage()}>Load more</Button>}
      </main>
    </div>
  );
}
