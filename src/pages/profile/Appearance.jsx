import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';

const choices = [['System', Monitor], ['Light', Sun], ['Dark', Moon]];

export default function Appearance() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'system');
  const [temporary, setTemporary] = useState(false);

  useEffect(() => {
    function sync(event) {
      if (event.key === 'tibuTheme' || event.key === null) {
        const next = event.newValue || 'system';
        document.documentElement.dataset.theme = next;
        setTheme(next);
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  function choose(next) {
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try {
      if (next === 'system') localStorage.removeItem('tibuTheme');
      else localStorage.setItem('tibuTheme', next);
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 font-heading text-lg font-bold text-ink">Appearance</legend>
      <div className="flex flex-wrap gap-2 rounded-card border border-border bg-surface p-2">
        {choices.map(([label, Icon]) => (
          <label key={label} className="flex min-h-11 flex-auto cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-sm font-bold text-body has-checked:bg-primary has-checked:text-primary-fg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary">
            <input type="radio" name="appearance" value={label.toLowerCase()} checked={theme === label.toLowerCase()}
              className="sr-only" onChange={(event) => choose(event.target.value)} />
            <Icon size={18} aria-hidden="true" />{label}
          </label>
        ))}
      </div>
      {temporary && <p role="status" className="mt-2 text-sm text-muted">Storage is unavailable. Your theme will last until you reload.</p>}
    </fieldset>
  );
}
