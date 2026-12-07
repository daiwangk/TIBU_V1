import { useId, useState } from 'react';
import Button from '../../components/ui/Button';
import ErrorState from '../../components/ui/ErrorState';
import Select from '../../components/ui/Select';
import Skeleton from '../../components/ui/Skeleton';
import Textarea from '../../components/ui/Textarea';
import { useComplaintHistory, useReviewComplaint } from '../../queries/grievance';
import { complaintDate, STATUSES } from './complaintModel';

export default function ComplaintReview({ item }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <p className="break-words text-sm">Reporter {item.guestEmail || item.reporterId || 'Deleted user'}</p>
      <p className="break-all text-sm">Target {item.targetId}</p>
      <p className="whitespace-pre-wrap break-words">{item.details}</p>
      <Button variant="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Close review' : 'Review complaint'}
      </Button>
      {open && <ReviewForm item={item} onSaved={() => setOpen(false)} />}
    </>
  );
}

function ReviewForm({ item, onSaved }) {
  const base = useId();
  const [offset, setOffset] = useState(0);
  const history = useComplaintHistory(item.id, offset);
  const save = useReviewComplaint();

  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    save.mutate({
      id: item.id, status: fields.get('status'), adminNote: fields.get('adminNote'),
      reply: fields.get('reply'), revision: history.data?.[0]?.id,
    }, { onSuccess: onSaved });
  }

  return (
    <>
      {offset === 0 && history.data?.length > 0 && (
        <form key={history.data[0].id} className="flex flex-col gap-3" onSubmit={submit}>
          <Select id={`${base}-status`} name="status" label="Status" defaultValue={history.data[0].status}>
            {Object.entries(STATUSES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Textarea id={`${base}-note`} name="adminNote" label="Internal admin note" defaultValue={history.data[0].adminNote ?? ''} maxLength={2000} rows={3} />
          <Textarea id={`${base}-reply`} name="reply" label="Reply visible to the signed-in reporter" defaultValue={history.data[0].reply ?? ''} maxLength={2000} rows={3} />
          {save.isError && <ErrorState error={save.error} onRetry={() => { history.refetch(); save.reset(); }} />}
          <Button type="submit" loading={save.isPending} disabled={!history.data?.length}>Save update</Button>
        </form>
      )}
      <h2 className="text-base font-semibold text-ink">Audit trail</h2>
      {history.isPending && <Skeleton className="h-14" />}
      {history.isError && <ErrorState error={history.error} onRetry={() => history.refetch()} />}
      <ol className="flex flex-col gap-3 text-sm">
        {history.data?.map((event) => (
          <li key={event.id} className="break-words">
            <p>{STATUSES[event.status]} · {complaintDate(event.createdAt)}</p>
            {event.actorId && <p>Admin {event.actorId}</p>}
            {event.adminNote && <p className="whitespace-pre-wrap">Internal note · {event.adminNote}</p>}
            {event.reply && <p className="whitespace-pre-wrap">Reply · {event.reply}</p>}
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-2">
        {offset > 0 && <Button variant="ghost" onClick={() => setOffset(offset - 20)}>Newer actions</Button>}
        {history.data?.length === 20 && <Button variant="ghost" onClick={() => setOffset(offset + 20)}>Older actions</Button>}
      </div>
    </>
  );
}
