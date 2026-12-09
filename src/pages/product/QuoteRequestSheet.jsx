import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../../components/ui/Button.jsx';
import Input from '../../components/ui/Input.jsx';
import Select from '../../components/ui/Select.jsx';
import Sheet from '../../components/ui/Sheet.jsx';
import Textarea from '../../components/ui/Textarea.jsx';
import { userMessage } from '../../lib/errors.js';
import { addCalendarDays, todayInIndia, validReadyBy } from '../../lib/marketplaceQuotes.js';
import { enquiryGateAction, useSendEnquiry } from '../../queries/enquiries.js';
import { useAuthStore } from '../../stores/auth.js';
import { useLoginGateStore } from '../../stores/loginGate.js';

export default function QuoteRequestSheet({ product, onClose }) {
  const [neededBy, setNeededBy] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [fulfilment, setFulfilment] = useState(product.pickupAvailable ? 'pickup' : 'delivery');
  const [notes, setNotes] = useState('');
  const requestId = useRef(null);
  const submitting = useRef(false);
  const authStatus = useAuthStore((state) => state.status);
  const navigate = useNavigate();
  const send = useSendEnquiry();
  const today = todayInIndia();
  const valid = validReadyBy(neededBy) && /^[1-9]\d{0,2}$/.test(quantity);

  function submit(event) {
    event.preventDefault();
    if (!valid || submitting.current) return;
    requestId.current ??= crypto.randomUUID();
    const input = {
      businessId: product.businessId,
      productId: product.id,
      quote: { id: requestId.current, neededBy, quantity: Number(quantity), fulfilment, notes: notes.trim() },
    };
    if (authStatus !== 'authenticated') {
      useLoginGateStore.getState().request(enquiryGateAction({ ...input, returnTo: window.location.pathname }));
      onClose();
      return;
    }

    submitting.current = true;
    send.mutate(input, {
      onSuccess: (threadId) => {
        onClose();
        navigate(`/enquiries/${encodeURIComponent(threadId)}`, { state: { focusThread: true } });
      },
      onError: () => { submitting.current = false; },
    });
  }

  return (
    <Sheet open onClose={onClose} busy={send.isPending} title="Request a quote">
      <form onSubmit={submit} className="flex flex-col gap-4 px-screen pb-6">
        <p className="text-sm text-muted">{product.name} · {product.businessName}</p>
        <fieldset disabled={send.isPending} className="grid grid-cols-2 gap-3">
          <Input id="quote-request-date" label="Needed by" type="date" required min={today}
            max={addCalendarDays(today, 365)} value={neededBy} onChange={(event) => setNeededBy(event.target.value)} />
          <Input id="quote-request-quantity" label="Quantity" type="number" inputMode="numeric" required
            min="1" max="999" value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          <Select id="quote-request-fulfilment" label="How you’ll get it"
            value={fulfilment} onChange={(event) => setFulfilment(event.target.value)}>
            {product.pickupAvailable && <option value="pickup">Pickup</option>}
            {product.deliveryAvailable && <option value="delivery">Delivery</option>}
          </Select>
          <div className="col-span-2">
            <Textarea id="quote-request-notes" label="Customisation or other details (optional)" rows={3}
              maxLength={1400} value={notes} onChange={(event) => setNotes(event.target.value)} />
          </div>
        </fieldset>
        {send.isError && <p role="alert" className="text-sm text-error">{userMessage(send.error)}</p>}
        <Button type="submit" loading={send.isPending} disabled={!valid || send.isPending}>Send quote request</Button>
      </form>
    </Sheet>
  );
}
