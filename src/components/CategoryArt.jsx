import { categoryFiles } from '../assets/categories';

// Let Vite fingerprint replacements and keep the WebPs out of the JS bundle.
const icons = import.meta.glob('../assets/categories/*.webp', {
  eager: true, query: '?url&no-inline', import: 'default',
});

export default function CategoryArt({ slug }) {
  const src = icons[`../assets/categories/${categoryFiles[slug]}`];
  return src ? <img src={src} width="192" height="192" alt="" /> : null;
}
