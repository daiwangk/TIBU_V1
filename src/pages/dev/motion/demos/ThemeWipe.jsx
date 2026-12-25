import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeWipe() {
  const [dark, set] = useState(false);
  return <button className="lab-swatch" aria-pressed={dark} onClick={() => set(!dark)}>
    <span className="lab-in" key={String(dark)}>{dark ? <Moon/> : <Sun/>} {dark ? 'Dusk' : 'Daylight'}</span>
  </button>;
}
