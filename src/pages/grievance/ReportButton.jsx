import { useState } from 'react';
import Button from '../../components/ui/Button';
import { useGrievanceConfig } from '../../queries/grievance';
import { useAuthStore } from '../../stores/auth';
import ReportSheet from './ReportSheet';

export default function ReportButton({ targetType, targetId }) {
  const { data: config } = useGrievanceConfig();
  const status = useAuthStore((state) => state.status);
  const [open, setOpen] = useState(false);
  if (!config || !targetId || status === 'loading') return null;

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>Report</Button>
      {open && <ReportSheet targetType={targetType} targetId={targetId}
        guest={status === 'guest'} onClose={() => setOpen(false)} />}
    </>
  );
}
