import Button from './Button';
import Blob from '../decor/Blob';
import Spark from '../decor/Spark';

/**
 * Empty state: the icon on a soft-sage blob with a coral spark (or a custom `illustration`),
 * a plum title, a line of copy and an optional action.
 * `action.to` renders the button as a link; otherwise `action.onClick` is called.
 *
 * @param {{
 *   icon?: React.ReactNode,
 *   illustration?: React.ReactNode,
 *   title: string,
 *   heading?: 'p' | 'h1',
 *   text?: string,
 *   action?: { label: React.ReactNode, onClick?: () => void, to?: string, replace?: boolean },
 *   actionVariant?: 'primary' | 'secondary' | 'accent',
 *   className?: string,
 * }} props
 */
export default function EmptyState({
  icon,
  illustration,
  title,
  heading: Title = 'p',
  text,
  action,
  actionVariant = 'primary',
  className = '',
}) {
  return (
    <div
      className={`state-layout ${className}`}
    >
      {illustration ?? (
        <span className="state-mark" aria-hidden="true">
          <Blob variant={2} className="state-blob" />
          <Spark className="state-spark" />
          <span className="relative text-primary">{icon}</span>
        </span>
      )}
      <div className="flex flex-col gap-1">
        <Title className="section-heading">{title}</Title>
        {text && <p className="font-body text-muted text-sm">{text}</p>}
      </div>
      {action && (
        <Button variant={actionVariant} to={action.to} replace={action.to ? action.replace : undefined} onClick={action.onClick}>
          {action.label}
        </Button>
      )}
    </div>
  );
}
