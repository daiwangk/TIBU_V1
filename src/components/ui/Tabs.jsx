import '../../styles/fields.css';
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
      <div role="tablist" aria-label={label} className={`ui-tabs no-scrollbar ${className}`}>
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
