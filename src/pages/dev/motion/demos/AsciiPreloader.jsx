import { useEffect, useState } from 'react';

export default function AsciiPreloader({ quiet }) {
  const [playing, set] = useState(false);
  useEffect(() => {
    if (!playing || quiet) return;
    const timer = setTimeout(() => set(false), 900);
    return () => clearTimeout(timer);
  }, [playing, quiet]);
  return <div className="lab-stack">
    <pre aria-label="Tibu" data-play={playing && !quiet}>{'##### # ###  #  #\n  #   # #  # #  #\n  #   # ###  #  #\n  #   # #  # #  #\n  #   # ###   ## '}</pre>
    <button className="lab-outline" onClick={() => set(!playing)}>{playing ? 'Skip' : 'Play brand study'}</button>
  </div>;
}
