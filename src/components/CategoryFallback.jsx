import '../styles/category-fallback.css';
import { createElement } from 'react';
import { getCategoryIcon } from '../lib/categoryIcons';

export default function CategoryFallback({ slug }) {
  return createElement(getCategoryIcon(slug), { size: 52, strokeWidth: 1.5 });
}
