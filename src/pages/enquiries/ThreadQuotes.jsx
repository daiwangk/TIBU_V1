import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import Input from '../../components/ui/Input.jsx';
import { userMessage } from '../../lib/errors.js';
import {
  addCalendarDays, displayQuoteDate, displayQuoteTime, formatQuotePrice, priceToPaise, quoteReadyInstant, todayInIndia, validReadyBy,
} from '../../lib/marketplaceQuotes.js';
import { useQuoteResponse, useThreadQuotes } from '../../queries/quotes.js';

function QuoteReply({ quote, response }) {
  const [total, setTotal] = useState('');
  const [readyOn, setReadyOn] = useState(validReadyBy(quote.needed_by));
  const [readyAt, setReadyAt] = useState('');
  const today = todayInIndia();
  const amount = priceToPaise(total);
  const valid = amount && validReadyBy(readyOn) && readyAt && quoteReadyInstant(readyOn, readyAt) > new Date();

  function submit(event) {
    event.preventDefault();
    if (valid && !response.isPending) response.mutate({ id: quote.id, offer: { total: amount, readyOn, readyAt } });
  }

  return (
    <form onSubmit={submit} className="mt-3">
      <fieldset disabled={response.isPending} className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Input id={`quote-total-${quote.id}`} label="Total (₹)" hint="Include any delivery or customisation charges."
            required inputMode="decimal" value={total} onChange={(event) => setTotal(event.target.value)} />
        </div>
        <Input id={`quote-date-${quote.id}`} label="Ready on" type="date" min={today} max={addCalendarDays(today, 365)}
          required value={readyOn} onChange={(event) => setReadyOn(event.target.value)} />
        <Input id={`quote-time-${quote.id}`} label="Time (IST)" type="time" required
          value={readyAt} onChange={(event) => setReadyAt(event.target.value)} />
        {validReadyBy(readyOn) && readyOn > quote.needed_by && (
          <p className="col-span-2 text-xs text-muted">This is later than the buyer requested.</p>
        )}
        <Button type="submit" size="sm" className="col-span-2" disabled={!valid || response.isPending}
          loading={response.isPending}>Send quote</Button>
      </fieldset>
    </form>
  );
}

function QuoteCard({ quote, threadId, isSeller, readOnly }) {
  const response = useQuoteResponse(threadId);
  const [confirming, setConfirming] = useState(false);
  const offered = quote.quote_total_paise !== null;
  const expired = offered && quoteReadyInstant(quote.quote_ready_on, quote.quote_ready_at) <= new Date();
  const status = quote.accepted_at ? 'Accepted' : expired ? 'Expired' : offered ? 'Quote sent' : 'Awaiting quote';
  const actionable = !readOnly && !quote.accepted_at && !expired;

  return (
    <li className="rounded-card border border-border bg-bg p-3">
      <p className="flex flex-wrap items-center justify-between gap-1 text-sm font-bold text-ink">
        <span>{quote.product_name}</span><span className="text-xs text-primary">{status}</span>
      </p>
      <p className="mt-1 text-xs text-muted">
        {quote.quantity} {quote.quantity === 1 ? 'item' : 'items'} · {quote.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}
        {' · Needed by '}{displayQuoteDate(quote.needed_by)}
      </p>
      {offered && (
        <p className="mt-2 text-sm text-ink">
          <strong>{formatQuotePrice(quote.quote_total_paise)}</strong> · Ready {displayQuoteDate(quote.quote_ready_on)}
          {' at '}{displayQuoteTime(quote.quote_ready_on, quote.quote_ready_at)} IST
        </p>
      )}
      {actionable && isSeller && !offered && <QuoteReply quote={quote} response={response} />}
      {actionable && !isSeller && offered && (
        <div className="mt-2">
          {confirming ? (
            <>
              <p className="mb-2 text-xs text-muted">Confirm this price and time with the seller. Arrange payment separately.</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={response.isPending}>Cancel</Button>
                <Button size="sm" loading={response.isPending} disabled={response.isPending}
                  onClick={() => response.mutate({ id: quote.id })}>Confirm acceptance</Button>
              </div>
            </>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => setConfirming(true)}>Accept quote</Button>
          )}
        </div>
      )}
      {response.isError && <p role="alert" className="mt-2 text-xs text-error">{userMessage(response.error)}</p>}
    </li>
  );
}

export default function ThreadQuotes({ threadId, isSeller, readOnly, refresh }) {
  const [open, setOpen] = useState(false);
  const quotes = useThreadQuotes(threadId);
  const previousRefresh = useRef(refresh);
  const { refetch } = quotes;
  useEffect(() => {
    if (refresh === previousRefresh.current) return;
    previousRefresh.current = refresh;
    void refetch();
  }, [refresh, refetch]);
  const rows = quotes.data ?? [];
  if (!rows.length && !quotes.isError) return null;

  return (
    <div className="flex items-center justify-between gap-2 border-t border-border px-screen">
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
        {rows.length ? `Quotes (${rows.length})` : 'Quotes'}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Quotes">
        {quotes.isError && (
          <p className="px-screen pb-3 text-sm text-error">
            Couldn’t refresh quotes. <button type="button" onClick={() => refetch()} className="underline">Retry</button>
          </p>
        )}
        <ul className="grid gap-3 px-screen pb-6" aria-busy={quotes.isFetching}>
          {rows.map((quote) => (
            <QuoteCard key={quote.id} quote={quote} threadId={threadId} isSeller={isSeller} readOnly={readOnly} />
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
