import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import ConfirmDialog from './ConfirmDialog';
import { X } from 'lucide-react';
import { toast } from 'sonner';
import { fileToObjectUrl } from '../lib/image';
import { shouldToast, userMessage } from '../lib/errors';
import PendingUpload from './PendingUpload';
import PhotoPicker from './PhotoPicker';
import ImagePlaceholder from './ui/ImagePlaceholder';
import IconButton from './ui/IconButton';

/**
 * A grid of saved photos (each with a Remove button) plus the ones still uploading, and an "Add photos"
 * button until `max` is reached. Uploads run one at a time; a failed one waits for Retry or Remove without
 * holding up the rest. `onBusyChange(true)` while an upload is queued or a photo change is in flight.
 *
 * @param {{
 *   images: Array<{ id: string, url: string }>,
 *   max: number,
 *   upload: (file: File) => Promise<unknown>,
 *   remove: (imageId: string) => Promise<unknown>,
 *   noun?: string,
 *   disabled?: boolean,
 *   onBusyChange?: (busy: boolean) => void,
 * }} props
 */
export default function PhotoGrid({ images, max, upload, remove, noun = 'photo', disabled = false, onBusyChange }) {
  const [pending, setPending] = useState([]);
  const [statuses, setStatuses] = useState({}); // pending key -> 'waiting' | 'uploading' | 'error'
  const [confirmId, setConfirmId] = useState(null);
  const [removingId, setRemovingId] = useState(null);
  const nextKey = useRef(0);
  const pendingRef = useRef([]);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);
  // Preview URLs are made when files are chosen and revoked when their row goes, or with the grid.
  useEffect(() => () => pendingRef.current.forEach((p) => p.preview && URL.revokeObjectURL(p.preview)), []);

  const uploading = pending.some((p) => statuses[p.key] !== 'error');
  const busy = uploading || removingId !== null;
  // One upload at a time: the one in flight, else the first waiting (a retried row queues behind it).
  const activeKey = (pending.find((p) => statuses[p.key] === 'uploading') ?? pending.find((p) => (statuses[p.key] ?? 'waiting') === 'waiting'))?.key;
  useLayoutEffect(() => {
    onBusyChange?.(busy);
  }, [busy, onBusyChange]);

  const room = max - images.length - pending.length;

  function handlePick(files) {
    const taken = files.slice(0, Math.max(room, 0));
    if (taken.length < files.length) toast.error(`You can add up to ${max} ${noun}s`);
    const additions = taken.map(file => ({ key: nextKey.current++, file, preview: fileToObjectUrl(file) }));
    setPending(list => [...list, ...additions]);
  }

  async function handleRemove(id) {
    if (disabled || busy) return;
    setRemovingId(id);
    try {
      await remove(id);
      toast.success('Photo removed');
    } catch (err) {
      // Network / forbidden / unknown errors already raise the global toast.
      if (!shouldToast(err)) toast.error(userMessage(err));
    } finally {
      setRemovingId(null);
      setConfirmId(null);
    }
  }

  function drop(key) {
    const gone = pending.find((p) => p.key === key);
    if (gone?.preview) URL.revokeObjectURL(gone.preview);
    setPending((list) => list.filter((p) => p.key !== key));
    setStatuses(({ [key]: discarded, ...remaining }) => {
      void discarded;
      return remaining;
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {images.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {images.map((image, i) => (
            <li key={image.id} className="relative aspect-square overflow-hidden rounded-card bg-lavender">
              <ImagePlaceholder src={image.url} alt={`${noun[0].toUpperCase()}${noun.slice(1)} ${i + 1}`} className="seller-photo h-full w-full" />
              <IconButton
                label={`Remove ${noun} ${i + 1}`}
                disabled={disabled || busy}
                onClick={() => setConfirmId(image.id)}
                className="absolute right-0.5 top-0.5 bg-surface/90"
              >
                <X size={18} aria-hidden="true" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={confirmId !== null} title="Remove this photo?"
        text="This photo will be removed from the listing." confirmLabel="Remove"
        loading={removingId !== null} onCancel={() => setConfirmId(null)} onConfirm={() => handleRemove(confirmId)} />
      {pending.length > 0 && (
        <ul className="flex flex-col gap-2">
          {pending.map((p) => (
            <li key={p.key}>
              <PendingUpload
                file={p.file}
                preview={p.preview}
                upload={upload}
                active={p.key === activeKey}
                disabled={disabled || removingId !== null}
                onStatusChange={(status) => setStatuses((s) => ({ ...s, [p.key]: status }))}
                onDone={() => drop(p.key)}
                onDismiss={() => drop(p.key)}
              />
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <PhotoPicker label={`Add ${noun}s`} multiple disabled={disabled || removingId !== null || room <= 0} onPick={handlePick} />
        <p role="status" className="font-body text-sm text-muted">
          {images.length} of {max} uploaded
          {pending.length > 0 && <> · {pending.filter(p => statuses[p.key] !== 'error').length} in progress · {pending.filter(p => statuses[p.key] === 'error').length} failed</>}
        </p>
      </div>
    </div>
  );
}
