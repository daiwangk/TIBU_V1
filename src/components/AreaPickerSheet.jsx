import { lazy, Suspense } from 'react';
import Sheet from './ui/Sheet';
import Spinner from './ui/Spinner';

const AreaPickerContent = lazy(() => import('./AreaPickerContent.jsx'));

/**
 * Location picker: "Use my current location" + a filterable list of Mumbai areas + "Clear location".
 * Failures from GPS stay inline so the area list keeps working.
 *
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   notice?: string,
 * }} props `notice` pre-fills the inline message (e.g. after a GPS failure elsewhere).
 */
export default function AreaPickerSheet({ open, onClose, notice }) {
  return (
    <Sheet open={open} onClose={onClose} title="Choose your location">
      {open && (
        <Suspense fallback={<div className="px-screen py-6" role="status" aria-label="Loading areas"><Spinner /></div>}>
          <AreaPickerContent onClose={onClose} notice={notice} />
        </Suspense>
      )}
    </Sheet>
  );
}
