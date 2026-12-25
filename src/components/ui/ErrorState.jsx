import { AlertCircle } from 'lucide-react';
import Button from './Button';
import Blob from '../decor/Blob';
import { userMessage } from '../../lib/errors';

/**
 * Error state with retry: the error icon on a blush blob (error on blush 5.4:1).
 * Text comes from `message`, else `userMessage(error)`, else a generic line.
 *
 * @param {{
 *   message?: string,
 *   error?: unknown,
 *   onRetry?: () => void,
 *   illustration?: React.ReactNode,
 *   className?: string,
 * }} props
 */
export default function ErrorState({
  message,
  error,
  onRetry,
  illustration,
  className = '',
}) {
  return (
    <div
      className={`state-layout ${className}`}
    >
      {illustration ?? <span className="error-mark" aria-hidden="true">
        <Blob variant={3} className="error-blob" />
        <AlertCircle size={28} strokeWidth={1.75} className="relative text-error" />
      </span>}
      <p role="alert" className="font-body text-body text-sm">{message ?? userMessage(error)}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
