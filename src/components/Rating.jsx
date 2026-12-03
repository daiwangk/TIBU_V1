import { Star } from 'lucide-react';
import { formatRating } from '../lib/format';

/** Visible score and decorative star, with the full rating announced once. */
export default function Rating({ rating, reviewCount, className = '' }) {
  const score = formatRating(rating, reviewCount);
  return (
    <span className={`business-rating ${className}`}>
      <Star size={14} strokeWidth={0} fill="currentColor" aria-hidden="true" className="text-coral" />
      <span className="sr-only">
        {score === 'New' ? 'No ratings yet' : `${score} out of 5${reviewCount > 0 ? `, ${reviewCount} review${reviewCount === 1 ? '' : 's'}` : ''}`}
      </span>
      <span aria-hidden="true" className="business-rating-score">{score}</span>
      {reviewCount > 0 && <span aria-hidden="true" className="business-rating-count">({reviewCount})</span>}
    </span>
  );
}
