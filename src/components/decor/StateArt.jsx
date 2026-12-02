const MARKS = {
  results: 'M30 34a12 12 0 1 0 24 0 12 12 0 1 0-24 0m21 9 10 10m-23-19h8',
  saved: 'M34 23h21v31l-10-7-11 7V23Zm5 10c0-4 5-4 6-1 2-3 6-3 6 1 0 3-4 6-6 8-2-2-6-5-6-8Z',
  messages: 'M32 25h25a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H43l-10 7v-7h-1a4 4 0 0 1-4-4V29a4 4 0 0 1 4-4Zm4 10h17m-17 6h12',
  error: 'M43 24a3 3 0 0 1 5 0l15 25a3 3 0 0 1-3 5H31a3 3 0 0 1-3-5l15-25Zm2 9v10m0 5h.1',
  missing: 'M33 21h16l9 9v24H33V21Zm16 0v10h9m-19 9h12m-12 6h7m15 6 7 7',
};

/** Decorative catalog/status artwork. Imported by the routes that use it. */
export default function StateArt({ kind }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 88 72" className="h-20 w-24 text-primary">
      <path d="M9 38c0-16 14-29 34-29 22 0 37 11 37 27S66 63 44 63 9 55 9 38Z"
        fill="currentColor" className={kind === 'error' ? 'text-blush' : 'text-mint'} />
      <path d="m68 11 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="currentColor" className="text-coral" />
      <path d={MARKS[kind]} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
