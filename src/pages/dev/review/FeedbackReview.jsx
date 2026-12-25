import { useState } from 'react';
import { Heart, Check } from 'lucide-react';
import { toast } from 'sonner';
import Chip from '../../../components/ui/Chip';
import Button from '../../../components/ui/Button';
import Card from '../../../components/ui/Card';
import Badge from '../../../components/ui/Badge';
import Skeleton from '../../../components/ui/Skeleton';
import ErrorState from '../../../components/ui/ErrorState';
import EmptyState from '../../../components/ui/EmptyState';

/** Explicit state selection keeps review independent of timers or network speed. */
export default function FeedbackReview() {
  const [state, show] = useState('Loading');
  return <>
    <div className="rv-row" role="group" aria-label="Preview states">
      {['Loading', 'Empty', 'Error', 'Ready'].map(name =>
        <Chip key={name} active={name === state} onToggle={() => show(name)}>{name}</Chip>)}
    </div>
    <Card className="rv-state" bordered>
      {state === 'Loading' && <div role="status" aria-label="Loading products">
        <Skeleton variant="circle" size="lg" />
        <Skeleton variant="text" />
        <Button loading>Saving</Button>
      </div>}
      {state === 'Empty' && <EmptyState icon={<Heart />} title="Nothing saved yet"
        text="Tap the heart on a product to keep it here." action={{ label: 'See example', onClick: () => show('Ready') }} />}
      {state === 'Error' && <ErrorState message="We couldn’t save your changes. Your draft is still here."
        onRetry={() => show('Ready')} />}
      {state === 'Ready' && <div role="status">
        <Badge tone="success"><Check size={14} /> Saved</Badge>
        <Button variant="accent" onClick={() => toast.success('Changes saved in this preview')}>Show confirmation</Button>
        <Button variant="secondary" disabled>Saving disabled</Button>
        <Button to="/unavailable" disabled>Unavailable link</Button>
      </div>}
    </Card>
  </>;
}
