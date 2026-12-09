import { useEffect, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import { userMessage } from '../../lib/errors.js';
import { displayIndiaInstant, displayQuoteDate, displayQuoteTime, formatQuotePrice } from '../../lib/marketplaceQuotes.js';
import { useQuoteResponse } from '../../queries/quotes.js';
import QuoteReply from './QuoteReply.jsx';

function Terms({ version }) {
  return (
    <>
      <p>
        <strong>{formatQuotePrice(version.totalPaise)}</strong> · Ready {displayQuoteDate(version.readyOn)}
        {' at '}{displayQuoteTime(version.readyOn, version.readyAt)} IST
      </p>
      <p className="mt-1 text-xs text-muted">Accept by {displayIndiaInstant(version.expiresAt)} IST</p>
    </>
  );
}

function useExpired(expiresAt) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!expiresAt || new Date(expiresAt).getTime() <= now) return;
    const remaining = new Date(expiresAt).getTime() - Date.now();
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, Math.min(remaining, 2147483647)));
    return () => clearTimeout(timer);
  }, [expiresAt, now]);
  return Boolean(expiresAt && new Date(expiresAt).getTime() <= now);
}

export default function QuoteCard({ quote, threadId, isSeller, readOnly }) {
  const response = useQuoteResponse(threadId);
  const [action, setAction] = useState('');
  const [latest, ...previous] = quote.versions;
  const expired = useExpired(latest?.expiresAt);
  const status = quote.acceptedAt ? 'Accepted' : latest?.declinedAt ? 'Declined'
    : expired ? 'Expired' : latest ? (latest.version > 1 ? 'Revised quote' : 'Quote sent') : 'Awaiting quote';
  const canRevise = isSeller && latest && !readOnly && !quote.acceptedAt;
  const canDecide = !isSeller && !readOnly && latest && !expired && !latest.declinedAt && !quote.acceptedAt;
  const confirming = action === 'accept' || action === 'decline';

  return (
    <li className="rounded-card border border-border bg-bg p-3">
      <p className="flex flex-wrap items-center justify-between gap-1 text-sm font-bold text-ink">
        <span>{quote.productName}</span><span className="text-xs text-primary">{status}</span>
      </p>
      <p className="mt-1 text-xs text-muted">
        {quote.quantity} {quote.quantity === 1 ? 'item' : 'items'} · {quote.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}
        {' · Needed by '}{displayQuoteDate(quote.neededBy)}
      </p>
      {latest && <div className="mt-2 text-sm text-ink"><Terms version={latest} /></div>}
      {previous.length > 0 && (
        <details className="mt-3 rounded-btn border border-border p-2">
          <summary className="flex min-h-11 cursor-pointer items-center text-xs font-semibold text-primary">
            Previous quotes ({previous.length})
          </summary>
          <ul className="grid gap-2">
            {previous.map((item) => (
              <li key={item.version} className="border-t border-border pt-2 text-sm">
                <p className="mb-1 text-xs font-semibold text-muted">
                  {item.declinedAt ? 'Declined · ' : ''}Version {item.version}
                </p>
                <Terms version={item} />
              </li>
            ))}
          </ul>
        </details>
      )}
      {canRevise && action !== 'revise' && (
        <Button className="mt-3" variant="secondary" size="sm" onClick={() => setAction('revise')}>Revise quote</Button>
      )}
      {isSeller && !readOnly && (!latest || (canRevise && action === 'revise')) && (
        <QuoteReply quote={quote} version={latest} response={response}
          onCancel={() => setAction('')} onSent={() => setAction('')} />
      )}
      {canDecide && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {confirming ? (
            <>
              <p className="w-full text-xs text-muted">
                {action === 'accept'
                  ? 'Confirm this price and time with the seller. Arrange payment separately.'
                  : 'The seller will see that you declined this offer.'}
              </p>
              <Button size="sm" variant="ghost" onClick={() => setAction('')} disabled={response.isPending}>Cancel</Button>
              <Button size="sm" loading={response.isPending} disabled={response.isPending}
                onClick={() => response.mutate({ id: quote.id, action, expectedVersion: latest.version })}>
                {action === 'accept' ? 'Confirm acceptance' : 'Confirm decline'}
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="secondary" onClick={() => setAction('accept')}>Accept quote</Button>
              <Button size="sm" variant="ghost" onClick={() => setAction('decline')}>Decline quote</Button>
            </>
          )}
        </div>
      )}
      {response.isError && <p role="alert" className="mt-2 text-xs text-error">{userMessage(response.error)}</p>}
    </li>
  );
}
