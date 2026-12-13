import { useId, useRef, useState } from 'react';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Sheet from '../../components/ui/Sheet';
import Textarea from '../../components/ui/Textarea';
import { useGrievanceConfig, useSubmitComplaint } from '../../queries/grievance';
import TextField from '../auth/TextField';
import { REASONS } from './complaintModel';

export default function ReportSheet({ targetType, targetId, guest, onClose }) {
  const base = useId();
  const submission = useSubmitComplaint();
  const config = useGrievanceConfig();
  const request = useRef(null);
  const [copied, setCopied] = useState(false);

  function submit(event) {
    event.preventDefault();
    if (submission.isPending) return;
    const fields = new FormData(event.currentTarget);
    const details = String(fields.get('details')).trim();
    const reason = fields.get('reason');
    const email = guest ? String(fields.get('email')).trim() : null;
    const payload = { targetType, targetId, reason, details, email };
    const value = JSON.stringify(payload);
    if (request.current?.value !== value) request.current = { value, id: crypto.randomUUID() };
    submission.mutate({ ...payload, requestId: request.current.id });
  }

  return (
    <Sheet open title={submission.isSuccess ? 'Complaint received' : 'Report this item'}
      busy={submission.isPending} onClose={onClose}>
      {config.isPending ? <p role="status">Loading report form…</p> : config.isError ? (
        <div className="flex flex-col gap-4">
          <p role="alert">We couldn’t load the report form.</p>
          <Button onClick={() => config.refetch()}>Try again</Button>
        </div>
      ) : !config.data ? (
        <div className="flex flex-col gap-4">
          <p>You can report this item by email.</p>
          <Button to="/grievance-redressal">Grievance Redressal</Button>
        </div>
      ) : submission.isSuccess ? (
        <div className="flex flex-col gap-4" role="status">
          <p>Your complaint ID is <strong className="break-all">{submission.data}</strong>.</p>
          <p>Keep this ID for any follow-up.</p>
          {navigator.clipboard?.writeText && <Button variant="secondary"
            onClick={() => navigator.clipboard.writeText(submission.data).then(() => setCopied(true), () => setCopied(false))}>
            {copied ? 'ID copied' : 'Copy complaint ID'}
          </Button>}
          {!guest && <Button to="/profile/complaints" variant="secondary">My complaints</Button>}
          <Button onClick={onClose}>Done</Button>
        </div>
      ) : (
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <Select id={`${base}-reason`} name="reason" label="Reason" required defaultValue="">
            <option value="" disabled>Choose a reason</option>
            {Object.entries(REASONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
          <Textarea id={`${base}-details`} name="details" label="What happened?" hint="Don't include phone numbers or personal details" maxLength={2000} required rows={4} />
          {guest && <TextField id={`${base}-email`} name="email" type="email" maxLength={254} label="Your email" required />}
          {submission.isError && <p role="alert" className="text-sm text-error">{submission.error.message}</p>}
          <Button type="submit" loading={submission.isPending}>Submit complaint</Button>
        </form>
      )}
    </Sheet>
  );
}
