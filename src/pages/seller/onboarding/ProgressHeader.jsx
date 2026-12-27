import { STEPS, STEP_COUNT } from './onboardingModel';

/**
 * "Step 3 of 7", the step's title and a segmented progress bar.
 *
 * @param {{ step: number }} props 1–7
 */
export default function ProgressHeader({ step }) {
  const current = STEPS.find((s) => s.n === step) ?? STEPS[0];
  return (
    <div className="seller-progress" aria-live="polite" aria-atomic="true">
      <p className="font-body text-sm font-semibold text-muted">
        Step {current.n} of {STEP_COUNT}
      </p>
      <h2 tabIndex={-1} id="seller-step-title" className="seller-title mt-1 text-3xl font-bold text-primary">{current.title}</h2>
      <ol className="mt-4 flex gap-1.5" aria-label="Shop setup">
        {STEPS.map((s) => (
          <li key={s.n} aria-current={s.n === step ? 'step' : undefined}
            className={`h-1.5 flex-1 rounded-full ${s.n <= current.n ? 'bg-primary' : 'bg-surface'}`}>
            <span className="sr-only">{s.title}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-ink">
        {step <= 3 ? 'Next saves this step. Return later to continue your draft.'
          : step === 6 ? 'Videos are optional. Continue without one if you prefer.'
            : step === 7 ? 'Check your shop before sending it to Tibu.' : 'Saved changes are kept with your shop.'}
      </p>
    </div>
  );
}
