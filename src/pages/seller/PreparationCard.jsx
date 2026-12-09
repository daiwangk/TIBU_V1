import { useState } from 'react';
import { CalendarDays } from 'lucide-react';
import ClosureDates from './ClosureDates.jsx';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import { userMessage } from '../../lib/errors.js';
import { usePreparation } from '../../queries/quotes.js';

const weekdays = [
  ['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'],
  ['Fri', 'Friday'], ['Sat', 'Saturday'], ['Sun', 'Sunday'],
];

export default function PreparationCard({ businessId }) {
  const { query, save } = usePreparation(businessId);
  const [draft, setDraft] = useState(null);
  const current = {
    days: query.data ? String(query.data.leadDays) : '',
    mask: query.data?.daysOff ?? 0,
    cutoff: query.data?.cutoff ?? '',
    closures: query.data?.closedDates ?? [],
  };
  const value = draft ?? current;
  const valid = /^\d{1,2}$/.test(value.days) && Number(value.days) <= 90 && value.mask !== 127;
  const dirty = Number(value.days) !== query.data?.leadDays || value.mask !== current.mask || value.cutoff !== current.cutoff
    || value.closures.join(',') !== current.closures.join(',');

  function saveSchedule(schedule) {
    save.mutate(schedule, { onSuccess: () => setDraft(null) });
  }

  return (
    <section className="rounded-card border border-border bg-surface p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-btn bg-lavender text-primary">
          <CalendarDays size={20} aria-hidden="true" />
        </span>
        <div>
          <h3 className="font-heading text-lg font-bold text-ink">Preparation time</h3>
          <p className="text-xs text-muted">Manage when your products appear in Ready by search.</p>
        </div>
      </div>
      {query.isPending && <p role="status" className="text-sm text-muted">Loading preparation time…</p>}
      {query.isError && (
        <p className="text-sm text-error">Couldn’t load preparation time. <button type="button" className="underline" onClick={() => query.refetch()}>Retry</button></p>
      )}
      {query.isSuccess && (
        <form className="mt-3" onSubmit={(event) => {
          event.preventDefault();
          if (valid && dirty && !save.isPending) {
            saveSchedule({ leadDays: Number(value.days), daysOff: value.mask, cutoff: value.cutoff || null, closedDates: value.closures });
          }
        }}>
          <fieldset disabled={save.isPending} className="grid gap-3">
            <Input id="preparation-days" type="number" label="Working days needed" inputMode="numeric" min="0" max="90"
              hint="Set 0 for same-day orders and mark eligible products available today."
              value={value.days} onChange={(event) => setDraft({ ...value, days: event.target.value })} />
            <fieldset>
              <legend className="text-sm font-semibold text-ink">Weekly days off</legend>
              <div className="mt-1 flex flex-wrap gap-2">
                {weekdays.map(([short, full], index) => (
                  <label key={full} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-btn border border-border px-2 text-sm text-ink">
                    <input type="checkbox" aria-label={full} checked={Boolean(value.mask & (1 << index))}
                      onChange={() => setDraft({ ...value, mask: value.mask ^ (1 << index) })} />
                    {short}
                  </label>
                ))}
              </div>
              {value.mask === 127 && <p role="alert" className="mt-1 text-xs text-error">Leave at least one working day open.</p>}
            </fieldset>
            <Input id="preparation-cutoff" type="time" label="Daily order cutoff (IST, optional)"
              hint="At or after the cutoff, preparation starts on your next working day."
              value={value.cutoff} onChange={(event) => setDraft({ ...value, cutoff: event.target.value })} />
            <ClosureDates dates={value.closures} onChange={(closures) => setDraft({ ...value, closures })} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" type="submit" loading={save.isPending} disabled={!valid || !dirty || save.isPending}>Save preparation time</Button>
              {query.data !== null && <Button size="sm" variant="ghost" onClick={() => saveSchedule(null)}>Remove estimate</Button>}
            </div>
          </fieldset>
          {save.isSuccess && draft === null && <p role="status" className="mt-3 text-xs text-muted">{query.data === null ? 'Estimate removed.' : 'Preparation time saved.'}</p>}
          {save.isError && <p role="alert" className="mt-3 text-sm text-error">{userMessage(save.error)}</p>}
        </form>
      )}
    </section>
  );
}
