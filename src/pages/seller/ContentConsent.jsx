import Skeleton from '../../components/ui/Skeleton';

export default function ContentConsent({ config, checked, onChange }) {
  if (config.isPending) return <Skeleton className="h-16" />;
  if (config.isError) return (
    <button className="control-focus min-h-11 text-left text-primary underline" type="button" onClick={() => config.refetch()}>
      Could not load the content consent. Try again
    </button>
  );
  if (!config.data) return null;
  return (
    <div className="flex flex-col gap-2">
      {config.data.draft && <p className="text-sm text-muted">Draft wording · pending client approval</p>}
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-card border border-border bg-surface p-3">
        <input type="checkbox" className="control-focus mt-1 h-5 w-5 shrink-0 accent-primary"
          checked={checked} onChange={(event) => onChange(event.target.checked)} required />
        <span className="text-sm text-ink">{config.data.text}</span>
      </label>
    </div>
  );
}
