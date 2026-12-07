import { lazy, Suspense, useState } from 'react';
import Button from '../../components/ui/Button';
import { useAuthStore } from '../../stores/auth';

const ReportSheet = lazy(() => import('./ReportSheet'));

export default function ReportButton({ targetType, targetId }) {
  const status = useAuthStore((state) => state.status);
  const [open, setOpen] = useState(false);
  if (!targetId) return null;

  return (
    <>
      <Button variant="ghost" size="sm" disabled={status === 'loading'} onClick={() => setOpen(true)}>Report</Button>
      {open && <Suspense fallback={<span className="sr-only" role="status">Loading report form</span>}>
        <ReportSheet targetType={targetType} targetId={targetId}
          guest={status === 'guest'} onClose={() => setOpen(false)} />
      </Suspense>}
    </>
  );
}
