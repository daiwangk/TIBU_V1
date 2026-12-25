export function clamp(value, limit) {
  return Math.max(-limit, Math.min(value, limit));
}

export function reorder(items, from, to) {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items;
  const result = items.slice();
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}

export function matches(item, query, category, today) {
  const label = [item.name, item.kind, item.area, item.maker].join(' ').toLowerCase();
  return (!today || item.today) && (category === 'All' || item.kind === category)
    && label.includes(query.trim().toLowerCase());
}

export function prefersLess(system, preview) {
  return system || preview;
}
