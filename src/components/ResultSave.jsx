import { toast } from 'sonner';
import { useAuthStore } from '../stores/auth';
import SaveButton from './SaveButton';
import './result-save.css';

/** Offer an explicit reversal after the write succeeds, scoped to this session. */
export default function ResultSave({ kind, id, overlay }) {
  function complete(saved, toggle, version) {
    const current = () => useAuthStore.getState().sessionVersion === version;
    if (!current()) return;
    toast.success(saved ? 'Saved' : 'Removed from Saved', {
      id: [version, kind, id].join('/'),
      icon: <span aria-hidden="true" className="result-check" />,
      action: saved ? undefined : {
        label: 'Undo',
        onClick: () => {
          if (current()) toggle({ kind, id, saved: true });
        },
      },
    });
  }
  return <SaveButton kind={kind} id={id} overlay={overlay} onCommit={complete} />;
}
