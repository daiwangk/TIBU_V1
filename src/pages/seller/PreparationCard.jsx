import { useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import { userMessage } from '../../lib/errors.js';
import { usePreparation } from '../../queries/quotes.js';

export default function PreparationCard({ businessId }) {
  const { query, save } = usePreparation(businessId);
  const [draft, setDraft] = useState(null);
  const current = query.data == null ? '' : String(query.data);
  const value = draft ?? current;
  const valid = /^\d{1,2}$/.test(value) && Number(value) <= 90;

  function saveDays(days) {
    save.mutate(days, { onSuccess: () => setDraft(null) });
  }

  return (
    <section className="rounded-card border border-border bg-surface p-4">
      <h3 className="font-heading text-lg font-bold text-ink">Preparation time</h3>
      {query.isPending && <p role="status" className="text-sm text-muted">Loading preparation time…</p>}
      {query.isError && (
        <p className="text-sm text-error">Couldn’t load preparation time. <button type="button" className="underline" onClick={() => query.refetch()}>Retry</button></p>
      )}
      {query.isSuccess && (
        <form className="mt-3 flex flex-col gap-3" onSubmit={(event) => {
          event.preventDefault();
          if (valid && Number(value) !== query.data && !save.isPending) saveDays(Number(value));
        }}>
          <Input id="preparation-days" type="number" label="Calendar days needed" inputMode="numeric" min="0" max="90"
            hint="Used in Ready by search. Set 0 for same-day orders, then mark eligible products available today."
            value={value} disabled={save.isPending} onChange={(event) => setDraft(event.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" type="submit" loading={save.isPending} disabled={!valid || Number(value) === query.data || save.isPending}>Save preparation time</Button>
            {query.data !== null && <Button size="sm" variant="ghost" disabled={save.isPending} onClick={() => saveDays(null)}>Remove estimate</Button>}
          </div>
          {save.isSuccess && draft === null && <p role="status" className="text-xs text-muted">{query.data === null ? 'Estimate removed.' : 'Preparation time saved.'}</p>}
          {save.isError && <p role="alert" className="text-sm text-error">{userMessage(save.error)}</p>}
        </form>
      )}
    </section>
  );
}
