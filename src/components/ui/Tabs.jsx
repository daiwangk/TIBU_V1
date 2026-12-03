/**
 * Controlled, automatically activated tab list. The owner renders the selected
 * panel with IDs based on the same per-instance prefix.
 */
export default function Tabs({ id, value, onChange, items, label, className = '' }) {
  function handleKeyDown(event, index) {
    let nextIndex;
    switch (event.key) {
      case 'ArrowRight': nextIndex = (index + 1) % items.length; break;
      case 'ArrowLeft': nextIndex = (index + items.length - 1) % items.length; break;
      case 'Home': nextIndex = 0; break;
      case 'End': nextIndex = items.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const next = items[nextIndex].value;
    onChange(next);
    const nextTab = document.getElementById(`${id}-tab-${next}`);
    nextTab?.focus();
    nextTab?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
  }

  return (
    <>
      <div role="tablist" aria-label={label} className={`flex overflow-x-auto no-scrollbar border-b border-border ${className}`}>
        {items.map((item, index) => {
          const selected = item.value === value;
          return (
            <button
              key={item.value}
              type="button"
              role="tab"
              id={`${id}-tab-${item.value}`}
              aria-selected={selected}
              aria-controls={`${id}-panel-${item.value}`}
              tabIndex={selected ? 0 : -1}
              onKeyDown={(event) => handleKeyDown(event, index)}
              onClick={() => onChange(item.value)}
              className={`
                relative min-h-11 min-w-11 shrink-0 px-4 py-3 font-body text-sm font-semibold
                after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary
                motion-safe:after:transition-[transform,opacity] motion-safe:after:duration-(--motion-standard) after:ease-ui
                focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary
                ${selected ? 'text-primary' : 'text-muted hover:text-body after:scale-x-0 after:opacity-0'}
              `}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.filter((item) => item.value !== value).map((item) => (
        <div key={item.value} hidden role="tabpanel" id={`${id}-panel-${item.value}`} aria-labelledby={`${id}-tab-${item.value}`} />
      ))}
    </>
  );
}
