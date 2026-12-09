import { useState } from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import { addCalendarDays, displayQuoteDate, todayInIndia, validReadyBy } from '../../lib/marketplaceQuotes.js';

const shortcuts = [[0, 'Today'], [1, 'Tomorrow'], [7, 'In a week']];

export default function ReadyByPicker({ date, onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(date);
  const today = todayInIndia();

  function apply(value) {
    onChange(value);
    setOpen(false);
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => { setDraft(date); setOpen(true); }}
        className="control-focus inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-surface px-3 text-sm font-bold text-primary hover:bg-lavender">
        <CalendarDays size={17} aria-hidden="true" />
        Ready by
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <Sheet open onClose={() => setOpen(false)} title="When do you need it?">
          <form className="grid gap-4 px-screen pb-6" onSubmit={(event) => {
            event.preventDefault();
            if (validReadyBy(draft)) apply(draft);
          }}>
            <div className="flex flex-wrap gap-2" aria-label="Choose a date">
              {shortcuts.map(([offset, label]) => {
                const value = addCalendarDays(today, offset);
                const selected = draft === value;
                return (
                  <button key={label} type="button" aria-pressed={selected} onClick={() => setDraft(value)}
                    className={`control-focus grid min-h-11 rounded-btn border border-border px-3 py-2 text-left ${selected ? 'bg-lavender text-primary' : 'bg-surface text-ink'}`}>
                    <span className="text-sm font-bold">{label}</span>
                    <span className="text-xs">{displayQuoteDate(value)}</span>
                  </button>
                );
              })}
            </div>
            <Input id="ready-by-shortcut-date" label="Or pick a date" type="date" min={today} max={addCalendarDays(today, 365)}
              value={draft} onChange={(event) => setDraft(event.target.value)}
              hint="Estimates use seller schedules. Confirm timing with the seller." />
            <div className="flex flex-wrap justify-end gap-2">
              {date && <Button variant="ghost" onClick={() => apply('')}>Clear date</Button>}
              <Button type="submit" disabled={!validReadyBy(draft)}>Show results</Button>
            </div>
          </form>
        </Sheet>
      )}
    </>
  );
}
