import { useLayoutEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import Button from '../../components/ui/Button';
import { useDecideApplication } from '../../queries/admin';
import { allowedActions, decideErrorMessage } from './adminModel';
import ReasonDialog from './ReasonDialog';

const DIALOG_TITLES = { reject: 'Reject application', unpublish: 'Unpublish shop' };

export default function AdminActions({ business, focusFallback }) {
  const decide = useDecideApplication();
  const submission = useRef(false);
  const opener = useRef(null);
  const [asking, setAsking] = useState(null);
  const [dialogError, setDialogError] = useState(null);
  const actions = allowedActions(business.status);

  useLayoutEffect(() => {
    if (asking || !opener.current) return;
    if (!opener.current.isConnected && document.activeElement === document.body) focusFallback.current?.focus();
    opener.current = null;
  }, [asking, focusFallback]);

  function closeDialog() {
    setAsking(null);
    setDialogError(null);
  }

  async function run(reason) {
    if (!asking || submission.current) return;
    submission.current = true;
    setDialogError(null);

    try {
      await decide.mutateAsync({ businessId: business.id, action: asking.action, reason });
      closeDialog();
      toast.success(asking.doneMessage);
    } catch (err) {
      if (err?.code === 'conflict' || err?.code === 'not_found') {
        closeDialog();
        toast.error(decideErrorMessage(err));
      } else {
        setDialogError(decideErrorMessage(err));
      }
    } finally {
      submission.current = false;
    }
  }

  return (
    <>
      {actions.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {actions.map((item) => (
            <Button
              key={item.action}
              type="button"
              variant={item.variant}
              className="flex-1"
              disabled={decide.isPending}
              onClick={(event) => {
                opener.current = event.currentTarget;
                setAsking(item);
              }}
            >
              {item.label}
            </Button>
          ))}
        </div>
      )}
      <ReasonDialog
        open={asking !== null}
        title={asking ? DIALOG_TITLES[asking.action] ?? `${asking.label} shop` : ''}
        description={asking?.needsReason
          ? `Explain the change needed for ${business.name}. This reason will be shared with the seller.`
          : `${business.name} will be visible to customers on Tibu.`}
        needsReason={asking?.needsReason}
        confirmLabel={asking?.label ?? ''}
        onConfirm={run}
        onCancel={closeDialog}
        loading={decide.isPending}
        serverError={dialogError}
      />
    </>
  );
}
