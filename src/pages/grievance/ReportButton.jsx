import { lazy, Suspense, useEffect, useState } from 'react';
import Button from '../../components/ui/Button';
import { useGrievanceConfig } from '../../queries/grievance';
import { useAuthStore } from '../../stores/auth';

const ReportSheet = lazy(() => import('./ReportSheet'));

export default function ReportButton({ targetType, targetId }) {
  const status = useAuthStore((state) => state.status);
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const { data: config } = useGrievanceConfig({ enabled: ready && Boolean(targetId) });

  useEffect(() => {
    // Give the listing and its heading fonts a chance to render first.
    let frame;
    let active = true;
    void document.fonts.ready.then(() => {
      if (active) frame = requestAnimationFrame(() => setReady(true));
    });
    return () => {
      active = false;
      cancelAnimationFrame(frame);
    };
  }, []);

  if (!targetId || !config) return null;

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
