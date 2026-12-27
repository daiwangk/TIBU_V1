import { useState } from 'react';
import Button from '../../../components/ui/Button';
import ErrorState from '../../../components/ui/ErrorState';
import Skeleton from '../../../components/ui/Skeleton';
import { shouldToast, userMessage } from '../../../lib/errors';
import { useSubmitChecklist, useSubmitForReview } from '../../../queries/seller';
import { useGrievanceConfig } from '../../../queries/grievance';
import FormAlert from '../../auth/FormAlert';
import ContentConsent from '../ContentConsent';
import { checklistAction, missingFromError } from './onboardingModel';
import RejectionReason from './RejectionReason';

/**
 * Step 7: what is still missing (each item links back to its step), then "Submit for review". If the
 * server still finds something missing, those items are shown instead. A shop that is already
 * submitted (editing while pending or live) just confirms the changes are saved.
 *
 * @param {{
 *   business: import('../../../services/contract.js').MyBusiness,
 *   onBack?: () => void,
 *   onGoTo: (step: number) => void,
 *   onSubmitted: () => void,
 * }} props `onSubmitted` also takes a submitted shop back to its status screen
 */
export default function ReviewStep({ business, onBack, onGoTo, onSubmitted }) {
  const checklist = useSubmitChecklist();
  const submit = useSubmitForReview();
  const config = useGrievanceConfig();
  const [accepted, setAccepted] = useState(null);
  const [failure, setFailure] = useState(null);
  const [serverMissing, setServerMissing] = useState(null);
  const canSubmit = business.status === 'draft' || business.status === 'rejected';

  if (!canSubmit) {
    return (
      <div className="flex flex-col gap-5">
        <FormAlert tone="success">Your changes are saved. Customers see them once your shop is live.</FormAlert>
        <div className="seller-actions">
          {onBack && <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={onBack}>Back</Button>}
          <Button type="button" size="lg" className="flex-[2]" onClick={onSubmitted}>Done</Button>
        </div>
      </div>
    );
  }

  if (checklist.isError) return <ErrorState error={checklist.error} onRetry={() => checklist.refetch()} />;
  if (!checklist.data) {
    return (
      <div className="flex flex-col gap-3" role="status" aria-label="Loading">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    );
  }

  const missing = serverMissing ?? checklist.data.missing;
  const ready = missing.length === 0;
  const version = config.data?.version;
  const canConfirm = config.isSuccess && (!version || accepted === version);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!ready || !canConfirm) return;
    setFailure(null);
    setServerMissing(null);
    try {
      await submit.mutateAsync(version);
      onSubmitted();
    } catch (err) {
      const fromServer = missingFromError(err);
      if (fromServer) setServerMissing(fromServer);
      // Network / unknown errors already raise the global toast; show the rest here.
      else if (!shouldToast(err)) setFailure(err);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <section className="rounded-card border border-border bg-surface p-4" aria-label="Application summary">
        <h3 className="seller-title text-2xl font-bold text-primary">{business.name}</h3>
        <p className="mt-1 text-sm text-body">{business.locality} · {business.products.length} product{business.products.length === 1 ? '' : 's'}</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
          {['Basics', 'Location', 'Contact', 'Branding', 'Products', 'Videos'].map((label, i) => (
            <Button key={label} type="button" variant="secondary" disabled={submit.isPending} onClick={() => onGoTo(i + 1)}>
              Edit {label.toLowerCase()}
            </Button>
          ))}
        </div>
      </section>
      {business.status === 'rejected' && <RejectionReason reason={business.rejectionReason} />}
      {failure && <FormAlert>{userMessage(failure)}</FormAlert>}

      {ready ? (
        <FormAlert tone="success">
          Everything is ready. Tibu checks every shop before it goes live, and you&apos;ll get a notification when yours is reviewed.
        </FormAlert>
      ) : (
        <section aria-labelledby="still-to-do" className="flex flex-col gap-3">
          <h3 id="still-to-do" className="font-heading text-lg font-bold text-ink">Still to do</h3>
          <p role="alert" className="text-sm text-body">Your draft is saved. Complete these steps before submitting.</p>
          <ul className="flex flex-col gap-2">
            {missing.map((item) => (
              <li key={item.key} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface p-3">
                <span className="font-body text-sm text-ink">{checklistAction(item.key)}</span>
                <Button type="button" variant="secondary" onClick={() => onGoTo(item.step)} aria-label={`Go to step ${item.step} · ${item.label}`}>
                  Go to step {item.step}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ContentConsent config={config} checked={Boolean(version && accepted === version)}
        onChange={(checked) => setAccepted(checked ? version : null)} />
      <div className="flex gap-3">
        {onBack && <Button type="button" variant="secondary" size="lg" className="flex-1" onClick={onBack} disabled={submit.isPending}>Back</Button>}
        <Button type="submit" size="lg" className="flex-[2]" disabled={!ready || !canConfirm} loading={submit.isPending}>
          {business.status === 'rejected' ? 'Resubmit for review' : 'Submit for review'}
        </Button>
      </div>
    </form>
  );
}
