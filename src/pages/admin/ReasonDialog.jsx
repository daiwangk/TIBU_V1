import { useEffect, useId, useRef, useState } from 'react';
import Button from '../../components/ui/Button';
import Dialog from '../../components/ui/Dialog';
import Textarea from '../../components/ui/Textarea';
import { REASON_MIN, validateReason } from './adminModel';

function DecisionForm({ confirmLabel, description, needsReason, onConfirm, onCancel, loading, serverError }) {
  const id = useId();
  const reasonField = useRef(null);
  const confirmButton = useRef(null);
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (serverError) confirmButton.current?.focus();
  }, [serverError]);

  function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    const message = needsReason ? validateReason(reason) : null;
    setError(message);
    if (message) {
      reasonField.current?.focus();
      return;
    }
    onConfirm(needsReason ? reason.trim() : null);
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 px-4 pb-4">
      {description && <p className="text-muted">{description}</p>}
      {needsReason && (
        <Textarea
          ref={reasonField}
          id={id}
          label="Reason"
          hint={`At least ${REASON_MIN} characters · ${reason.trim().length} entered`}
          error={error ?? undefined}
          value={reason}
          disabled={loading}
          required
          onChange={(e) => {
            setReason(e.target.value);
            setError(null);
          }}
          rows={4}
        />
      )}
      {serverError && <p role="alert" className="text-sm font-semibold text-error">{serverError}</p>}
      <div className="flex flex-wrap gap-3">
        <Button type="button" variant="secondary" className="flex-1" onClick={onCancel} disabled={loading}>Cancel</Button>
        <Button ref={confirmButton} type="submit" variant={needsReason ? 'danger' : 'primary'} className="flex-1" loading={loading}>
          {serverError ? `Retry ${confirmLabel.toLowerCase()}` : confirmLabel}
        </Button>
      </div>
    </form>
  );
}

/** Opens a native moderation dialog. The form resets each time it opens. */
export default function ReasonDialog({
  open, title, confirmLabel, description, onConfirm, onCancel, needsReason = true, loading = false, serverError = null,
}) {
  return (
    <Dialog open={open} onClose={onCancel} title={title} busy={loading}>
      {open && (
        <DecisionForm
          confirmLabel={confirmLabel}
          description={description}
          needsReason={needsReason}
          onConfirm={onConfirm}
          onCancel={onCancel}
          loading={loading}
          serverError={serverError}
        />
      )}
    </Dialog>
  );
}
