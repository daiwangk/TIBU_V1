import { Heart } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { saveGateAction } from '../lib/savedHelpers';
import { useIsSaved, useToggleSave } from '../queries/saved';
import { useAuthStore } from '../stores/auth';
import { useLoginGateStore } from '../stores/loginGate';
import IconButton from './ui/IconButton';

/**
 * Heart toggle for a product or business. Signed in → optimistic save/unsave; guest → login sheet, and
 * the save happens after login (GateResumer replays it). Safe inside a card link: the tap never
 * follows the link.
 *
 * @param {{ kind: 'product' | 'business', id: string, onCommit?: Function, overlay?: boolean, className?: string }} props
 *   overlay — round light background for use on top of card images
 */
export default function SaveButton({ kind, id, onCommit, overlay = false, className = '' }) {
  const status = useAuthStore((s) => s.status);
  const saved = useIsSaved(kind, id);
  const toggle = useToggleSave();
  const requestLogin = useLoginGateStore((s) => s.request);
  const { pathname, search } = useLocation();

  function handleClick(e) {
    e.preventDefault();
    e.stopPropagation();
    if (toggle.isPending || status === 'loading') return;
    if (status !== 'authenticated') {
      requestLogin(saveGateAction(kind, id, pathname + search));
      return;
    }
    const version = useAuthStore.getState().sessionVersion;
    const change = { kind, id, saved: !saved };
    // Optimistic removal can unmount this card before the write completes.
    // The mutation handles rollback and failure feedback even after unmount.
    if (!onCommit) return toggle.mutate(change);
    toggle.mutateAsync(change).then(() => onCommit(!saved, toggle.mutate, version), () => {});
  }

  return (
    <IconButton
      label={saved ? 'Remove from saved' : 'Save'}
      aria-pressed={saved}
      onClick={handleClick}
      className={`save-button ${overlay ? 'save-overlay' : ''} ${className}`}
    >
      <span className="save-mark" aria-hidden="true">
        <Heart size={20} />
        <span><Heart size={20} fill="currentColor" /></span>
      </span>
    </IconButton>
  );
}
