import { useState } from 'react';
import { Heart, Moon, Sun, MapPin, Check, RotateCcw, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import Logo from '../../../components/brand/Logo';
import Price from '../../../components/Price';
import ConfirmDialog from '../../../components/ConfirmDialog';
import Card from '../../../components/ui/Card';
import Button from '../../../components/ui/Button';
import IconButton from '../../../components/ui/IconButton';
import Badge from '../../../components/ui/Badge';
import Avatar from '../../../components/ui/Avatar';
import ImagePlaceholder from '../../../components/ui/ImagePlaceholder';
import Tabs from '../../../components/ui/Tabs';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import Textarea from '../../../components/ui/Textarea';
import Switch from '../../../components/ui/Switch';
import Chip from '../../../components/ui/Chip';
import Sheet from '../../../components/ui/Sheet';
import FeedbackReview from './FeedbackReview';
import './review.css';

const samples = [
  ['cakes', 'Strawberry cloud cake', 'Crumb & Co.', 'Bandra West', 'Desserts', 1250, 'Soft vanilla sponge with strawberries and freshly whipped cream.'],
  ['crochet', 'Daisy crochet tote', 'Loop & Purl', 'Khar West', 'Crochet', 1650, 'Soft cotton with raised daisies and sturdy handles.'],
  ['jewellery', 'Hammered gold hoops', 'Studio Mogra', 'Santacruz', 'Jewellery', 890, 'Lightweight hoops with a hand-hammered finish.'],
  ['candles', 'Amber candle duo', 'Afterglow', 'Bandra East', 'Handmade', 650, 'Two small-batch candles in amber glass.'],
].map(([id, name, shop, area, category, price, note]) =>
  ({ id, name, shop, area, category, price, note, today: true, pickup: true, delivery: false }));
const tabs = ['Details', 'Options', 'Feedback'].map(label => ({ label, value: label }));
const photos = JSON.parse(document.getElementById('review-photos')?.textContent || '{}');
const art = { cakes: 'desserts', candles: 'handmade', jewellery: 'jewellery', crochet: 'crochet' };
const photo = id => photos[id] || '/src/assets/categories/' + art[id] + '.webp';

/** Local, disposable examples. No account, service calls or application state. */
export default function ComponentReview() {
  const [night, setNight] = useState(false);
  const [tab, setTab] = useState('Details');
  const [index, choose] = useState(0);
  const [drafts, setDrafts] = useState(samples);
  const [modal, open] = useState('');
  const [saved, setSaved] = useState([]);
  const item = drafts[index];
  const liked = saved.includes(index);
  const change = patch => setDrafts(rows => rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  const priceValid = /^[1-9]\d{0,6}$/.test(item.price);
  const valid = item.name.trim() && priceValid;
  function toggleSaved() {
    setSaved(liked ? saved.filter(i => i !== index) : [...saved, index]);
    toast.success(liked ? 'Removed from Saved' : 'Added to Saved', {
      id: 'review-save', action: { label: 'Undo', onClick: () => setSaved(saved) },
    });
  }
  return (
    <section className="review" data-night={night} aria-label="Interactive component gallery">
      <header className="rv-head">
        <Logo />
        <span>Component gallery</span>
        <IconButton label={night ? 'Light mode' : 'Dark mode'} onClick={() => setNight(!night)}>
          {night ? <Sun size={20} /> : <Moon size={20} />}
        </IconButton>
      </header>
      <div className="rv-spread">
        <div>
          <Card padded={false} className="rv-listing">
            <div className="rv-image">
              <ImagePlaceholder src={photo(item.id)} alt={item.name || 'Sample product'} eager />
              <IconButton label={liked ? 'Remove from Saved' : 'Save product'} className="rv-heart"
                aria-pressed={liked} onClick={toggleSaved}>
                <Heart size={21} fill={liked ? 'currentColor' : 'none'} />
              </IconButton>
              {item.today && <Badge tone="success"><Check size={14} /> Available today</Badge>}
            </div>
            <div className="rv-caption">
              <h2>{item.name.trim() || 'Untitled'}</h2>
              {priceValid && <Price size="lg" value={Number(item.price)} />}
            </div>
            <div className="rv-maker">
              <Avatar name={item.shop} size={36} />
              <strong>{item.shop}</strong>
              <span><MapPin size={15} />{item.area}</span>
            </div>
          </Card>
          <div className="rv-thumbs" role="group" aria-label="Sample products">
            {samples.map((s, i) => (
              <button key={s.id} type="button" aria-label={s.name} aria-pressed={index === i}
                onClick={() => choose(i)}>
                <img src={photo(s.id)} alt="" width="64" height="64" />
              </button>
            ))}
          </div>
        </div>
        <div className="rv-controls">
          <div className="rv-title">
            <h2>Listing preview</h2>
            <IconButton label="Reset example" onClick={() => open('reset')}><RotateCcw size={19} /></IconButton>
          </div>
          <Tabs id="review" items={tabs} value={tab} onChange={setTab} label="Component examples" />
          <div role="tabpanel" tabIndex={0} id={'review-panel-' + tab} aria-labelledby={'review-tab-' + tab}>
            {tab === 'Details' && <>
              <Input label="Product name" id="rv-name" value={item.name} maxLength={70}
                onChange={e => change({ name: e.target.value })}
                error={!item.name.trim() && 'Enter a product name.'} />
              <div className="rv-fields">
                <Input label="Price (₹)" inputMode="numeric" id="rv-price" value={item.price}
                  onChange={e => change({ price: e.target.value })}
                  error={!priceValid && 'Enter a positive price in whole rupees, up to 7 digits.'} />
                <Select label="Category" id="rv-category" value={item.category} onChange={e => change({ category: e.target.value })}>
                  {samples.map(s => <option key={s.id}>{s.category}</option>)}
                </Select>
              </div>
              <Textarea id="rv-note" rows={3} label="Description" value={item.note}
                onChange={e => change({ note: e.target.value })} />
            </>}
            {tab === 'Options' && <>
              <fieldset>
                <legend>How can buyers get it?</legend>
                <div className="rv-row">
                  <Chip active={item.pickup} onToggle={() => change({ pickup: !item.pickup })}>Pickup</Chip>
                  <Chip active={item.delivery} onToggle={() => change({ delivery: !item.delivery })}>Delivery</Chip>
                </div>
              </fieldset>
              <Input id="rv-area" label="Area" value={item.area} hint="Fixed for this sample shop." disabled />
            </>}
            {tab === 'Feedback' ? <FeedbackReview /> : <>
              <Switch id="rv-today" checked={item.today} label="Available today" onChange={today => change({ today })} />
              <Button size="lg" disabled={!valid} onClick={() => open('sample')}>Preview listing <ArrowRight size={18} /></Button>
            </>}
          </div>
        </div>
      </div>
      <ConfirmDialog open={modal === 'reset'} title="Reset this example?" text="This restores the sample details for the selected product."
        confirmLabel="Reset" onCancel={() => open('')} onConfirm={() => {
          change(samples[index]); open(''); toast.success('Example restored');
        }} />
      <Sheet open={modal === 'sample'} title="Listing summary" onClose={() => open('')}>
        <div className="rv-summary">
          <Badge>{item.category}</Badge>
          <h2>{item.name}</h2>
          <Price value={Number(item.price)} size="lg" />
          <p>{item.note}</p>
          <p>{[item.pickup && 'Pickup', item.delivery && 'Delivery', item.today && 'Available today'].filter(Boolean).join(' · ')}</p>
          <Button onClick={() => open('')}>Done</Button>
        </div>
      </Sheet>
    </section>
  );
}
