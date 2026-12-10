import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import {
  addCalendarDays, priceToPaise, quoteReadyInstant, todayInIndia, validReadyBy,
} from '../../lib/marketplaceQuotes.js';

export default function QuoteReply({ quote, version, response, onCancel, onSent }) {
  const today = todayInIndia();
  const maxDate = addCalendarDays(today, 365);
  const [total, setTotal] = useState(version ? (version.totalPaise / 100).toFixed(2) : '');
  const [readyOn, setReadyOn] = useState(validReadyBy(version?.readyOn ?? quote.neededBy));
  const [readyAt, setReadyAt] = useState(version?.readyAt.slice(0, 5) ?? '');
  const [expiresOn, setExpiresOn] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const amount = priceToPaise(total);
  const ready = quoteReadyInstant(readyOn, readyAt);
  const expires = quoteReadyInstant(expiresOn, expiresAt);
  const expiryTooLate = expires > ready;
  const valid = amount && validReadyBy(readyOn) && expires > new Date() && expires <= ready;

  function submit(event) {
    event.preventDefault();
    if (!valid || response.isPending) return;
    response.mutate({
      id: quote.id,
      action: 'offer',
      expectedVersion: version?.version ?? 0,
      offer: { total: amount, readyOn, readyAt, expiresAt: expires.toISOString() },
    }, { onSuccess: onSent });
  }

  return (
    <form onSubmit={submit} className="mt-3">
      <fieldset disabled={response.isPending} className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Input id={`quote-total-${quote.id}`} label="Total (₹)" hint="Include any delivery or customisation charges."
            required inputMode="decimal" value={total} onChange={(event) => setTotal(event.target.value)} />
        </div>
        <Input id={`quote-date-${quote.id}`} label="Ready on" type="date" min={today} max={maxDate}
          required value={readyOn} onChange={(event) => setReadyOn(event.target.value)} />
        <Input id={`quote-time-${quote.id}`} label="Ready time (IST)" type="time" required
          value={readyAt} onChange={(event) => setReadyAt(event.target.value)} />
        {validReadyBy(readyOn) && readyOn > quote.neededBy && (
          <p className="col-span-2 text-xs text-muted">This is later than the buyer requested.</p>
        )}
        <Input id={`quote-expiry-date-${quote.id}`} label="Accept by" type="date" min={today} max={readyOn || maxDate}
          required value={expiresOn} onChange={(event) => setExpiresOn(event.target.value)} />
        <Input id={`quote-expiry-time-${quote.id}`} label="Expiry time (IST)" type="time" required
          value={expiresAt} onChange={(event) => setExpiresAt(event.target.value)} />
        {expiryTooLate && <p role="alert" className="col-span-2 text-xs text-error">The quote must expire by the ready time.</p>}
        <div className="col-span-2 flex flex-wrap justify-end gap-2">
          {version && <Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>}
          <Button type="submit" size="sm" disabled={!valid || response.isPending} loading={response.isPending}>
            {version ? 'Send revised quote' : 'Send quote'}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
