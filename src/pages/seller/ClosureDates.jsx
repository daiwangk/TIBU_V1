import { useState } from 'react';
import { CalendarOff, X } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import { addCalendarDays, displayQuoteDate, todayInIndia, validReadyBy } from '../../lib/marketplaceQuotes.js';

export default function ClosureDates({ dates, onChange }) {
  const [date, setDate] = useState('');
  const today = todayInIndia();
  const canAdd = validReadyBy(date) && !dates.includes(date) && dates.length < 30;

  return (
    <fieldset className="grid gap-2 rounded-card border border-border bg-bg p-3">
      <legend className="px-1 text-sm font-bold text-ink">One-off closures</legend>
      <p className="flex items-start gap-2 text-sm text-muted">
        <CalendarOff size={17} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
        Block holidays or fully booked days from Ready by search.
      </p>
      {dates.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {dates.map((day) => (
            <li key={day}>
              <button type="button" aria-label={`Remove closure for ${displayQuoteDate(day)}`}
                className="control-focus inline-flex min-h-11 items-center gap-2 rounded-full bg-lavender px-3 text-sm text-ink"
                onClick={() => onChange(dates.filter((item) => item !== day))}>
                {displayQuoteDate(day)} <X size={14} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-0 flex-1">
          <Input id="closure-date" label="Closure date" type="date" min={today} max={addCalendarDays(today, 365)}
            value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        <Button type="button" variant="secondary" size="sm" className="min-h-11" disabled={!canAdd} onClick={() => {
          onChange([...dates, date].sort());
          setDate('');
        }}>Add date</Button>
      </div>
      {date && dates.includes(date) && <p role="status" className="text-xs text-muted">That date is already blocked.</p>}
      {dates.length === 30 && <p role="status" className="text-xs text-muted">You can keep up to 30 upcoming closure dates.</p>}
    </fieldset>
  );
}
