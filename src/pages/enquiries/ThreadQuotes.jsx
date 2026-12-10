import { useEffect, useRef, useState } from 'react';
import Button from '../../components/ui/Button.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import QuoteCard from './QuoteCard.jsx';
import { useThreadQuotes } from '../../queries/quotes.js';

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
            <QuoteCard key={`${quote.id}:${quote.versions[0]?.version ?? 0}`} quote={quote} threadId={threadId} isSeller={isSeller} readOnly={readOnly} />
          ))}
        </ul>
      </Sheet>
    </div>
  );
}
