import { useEffect, useState } from 'react';

export default function TextDecode({ quiet }) {
  const phrase = 'BANDRA';
  const [n, set] = useState(phrase.length);
  useEffect(() => {
    if (quiet || n === phrase.length) return;
    const t = setTimeout(() => set(n + 1), 50);
    return () => clearTimeout(t);
  }, [n, quiet]);
  return <button className="lab-code" aria-label="Decode Bandra" onClick={() => set(quiet ? phrase.length : 0)}>
    <span aria-hidden="true">{quiet ? phrase : phrase.slice(0, n) + 'ZK3*L?'.slice(n)}</span></button>;
}
