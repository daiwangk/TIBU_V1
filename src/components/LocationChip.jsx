import { useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import AreaPickerSheet from './AreaPickerSheet';
import { useVisibleLocation } from '../stores/location';

/**
 * Header chip showing the current location ("Set location" when none); opens the area picker.
 * A soft-sage pill inside a 44 px touch target. Text on mint stays ink/body/primary (D40).
 *
 * @param {{ className?: string }} props
 */
export default function LocationChip({ className = '' }) {
  const label = useVisibleLocation((s) => s.label);
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label ? `Change location: ${label}` : 'Change location'}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`location-trigger ${className}`}
      >
        <span className="location-pill">
          <MapPin size={16} strokeWidth={2} aria-hidden="true" className="flex-shrink-0 text-primary" />
          <span className="truncate">{label === undefined ? 'Checking location…' : label ?? 'Set location'}</span>
          <ChevronDown size={14} strokeWidth={2} aria-hidden="true" className="flex-shrink-0 text-body" />
        </span>
      </button>
      <AreaPickerSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
