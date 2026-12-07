import { useState } from 'react';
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

  return (
    <div className="min-h-svh bg-bg">
      <PageHeader title={admin ? 'Complaints' : 'My complaints'} fallbackTo={admin ? '/admin' : '/grievance-redressal'} />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-screen py-6">
        {admin && config.data && (
          <div className="grid gap-3 sm:grid-cols-2">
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
        {(config.isPending || (config.data && list.isPending)) && <Skeleton className="h-24" />}
        {error && <ErrorState error={error} onRetry={retry} />}
        {!error && config.data === null && (
          <EmptyState title="Online complaints are unavailable" text="You can email the Grievance Officer from the Grievance Redressal page."
            action={{ label: 'Grievance Redressal', to: '/grievance-redressal' }} />
        )}
        {!error && list.isSuccess && items.length === 0 && <EmptyState title="No complaints to show" />}
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id} className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4">
              <p className="font-semibold text-ink">{REASONS[item.reason]} · {STATUSES[item.status]}</p>
              <p className="break-all text-sm text-muted">{item.id}</p>
              <p className="text-sm text-muted">{item.targetType} · {complaintDate(item.createdAt)}</p>
              {item.resolvedAt && <p className="text-sm text-muted">Closed {complaintDate(item.resolvedAt)}</p>}
              {admin ? <ComplaintReview item={item} /> : item.reply && <p className="whitespace-pre-wrap break-words">{item.reply}</p>}
            </li>
          ))}
        </ul>
        {list.hasNextPage && <Button variant="secondary" loading={list.isFetchingNextPage}
          onClick={() => list.fetchNextPage()}>Load more</Button>}
      </main>
    </div>
  );
}
