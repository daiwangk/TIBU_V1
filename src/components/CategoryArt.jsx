import { categoryFiles } from '../assets/categories';

const icons = import.meta.glob('../assets/categories/*.{webp,png}', {
  eager: true, query: '?url&no-inline', import: 'default',
});

export default function CategoryArt({ slug, compact }) {
  const src = icons[`../assets/categories/${categoryFiles[slug]}`];
  if (!src) return null;
  return <img src={src} width="192" height="192" alt="" decoding="async" fetchPriority={compact ? 'low' : undefined} />;
}
