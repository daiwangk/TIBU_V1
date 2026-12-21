import { useState } from 'react';
import { MapPin, X } from 'lucide-react';
import AreaPickerSheet from '../../components/AreaPickerSheet';
import Button from '../../components/ui/Button';
import IconButton from '../../components/ui/IconButton';
import { useLocationStore, useVisibleLocation } from '../../stores/location';
import { userMessage } from '../../lib/errors';

/**
 * First-visit prompt under the hero. Never asks the browser for permission by itself —
 * only when the user taps "Use my location". Shown until the user has used or dismissed it.
 * If GPS fails, the area picker opens with the reason so the user can pick an area instead.
 */
export default function LocationPrompt() {
  const asked = useLocationStore((s) => s.asked);
  const hasLocation = useVisibleLocation((s) => s.lat != null);
  const requestGps = useLocationStore((s) => s.requestGps);
  const markAsked = useLocationStore((s) => s.markAsked);

  const [locating, setLocating] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState('');

  async function handleGps() {
    setLocating(true);
    try {
      await requestGps();
    } catch (e) {
      markAsked();
      setNotice(userMessage(e));
      setPickerOpen(true);
    } finally {
      setLocating(false);
    }
  }

  function handleChooseArea() {
    markAsked();
    setNotice('');
    setPickerOpen(true);
  }

  const showCard = !asked && hasLocation === false;

  return (
    <>
      {showCard && (
        <section
          aria-label="Find businesses near you"
          className="location-prompt"
        >
          <div className="location-prompt-copy">
            <span className="location-prompt-icon">
              <MapPin size={16} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <h2 className="location-title">Near you?</h2>
          </div>
          <div className="location-prompt-actions">
            <Button size="sm" variant="secondary" loading={locating} onClick={handleGps} className="location-gps">
              Use my location
            </Button>
            <Button size="sm" variant="ghost" onClick={handleChooseArea} className="location-area">
              Choose area
            </Button>
          </div>
          <IconButton label="Dismiss" onClick={markAsked} className="location-dismiss">
            <X size={17} strokeWidth={1.75} aria-hidden="true" />
          </IconButton>
        </section>
      )}
      <AreaPickerSheet open={pickerOpen} onClose={() => setPickerOpen(false)} notice={notice} />
    </>
  );
}
