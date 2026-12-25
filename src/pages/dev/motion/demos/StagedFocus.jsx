import { useRef } from 'react';

export default function StagedFocus() {
  const dialog = useRef(null);
  return <>
    <button className="lab-primary" onClick={() => dialog.current.showModal()}>Filter by price</button>
    <dialog ref={dialog} aria-label="Price filter">
      <form method="dialog" className="lab-stack">
        <label>Maximum price in ₹<input inputMode="numeric" type="number" min="0" autoFocus/></label>
        <p className="lab-later">Leave blank for all prices.</p>
        <button className="lab-primary">Done</button>
      </form>
    </dialog>
  </>;
}
