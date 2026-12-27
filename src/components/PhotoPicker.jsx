import { toast } from 'sonner';
import { useRef } from 'react';
import Button from './ui/Button';

/**
 * A button that opens the phone's photo picker (camera or gallery). Calls `onPick` with the chosen files.
 *
 * @param {{
 *   label: React.ReactNode,
 *   onPick: (files: File[]) => void,
 *   multiple?: boolean,
 *   disabled?: boolean,
 *   variant?: 'primary' | 'secondary' | 'accent' | 'ghost',
 *   className?: string,
 * }} props
 */
export default function PhotoPicker({ label, onPick, multiple = false, disabled = false, variant = 'secondary', className = '' }) {
  const inputRef = useRef(null);

  function handleChange(e) {
    const files = Array.from(e.target.files ?? []);
    // Clear it so choosing the same photo again still fires a change.
    e.target.value = '';
    if (disabled) return;
    const valid = files.filter(file => file.type.startsWith('image/') && file.size > 0 && file.size <= 10 * 1024 * 1024);
    if (valid.length !== files.length) toast.error('Some files were skipped. Choose non-empty images up to 10 MB each.');
    if (valid.length) onPick(valid);
  }

  return (
    <>
      <input ref={inputRef} type="file" accept="image/*" multiple={multiple} disabled={disabled} hidden onChange={handleChange} />
      <Button type="button" variant={variant} disabled={disabled} className={className} onClick={() => inputRef.current?.click()}>
        {label}
      </Button>
    </>
  );
}
