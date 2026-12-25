import { useId, useState } from 'react';
import Tabs from '../../../../components/ui/Tabs';

export default function TabPill() {
  const [value, set] = useState('products');
  const id = useId();
  return <div className="lab-stack">
    <Tabs id={id} label="Result type" value={value} onChange={set} className="lab-pill"
      items={[{ value: 'products', label: 'Products' }, { value: 'shops', label: 'Shops' }]}/>
    <p role="tabpanel" tabIndex={0} id={id + '-panel-' + value} aria-labelledby={id + '-tab-' + value}>
      {value === 'products' ? 'Strawberry cloud cake' : 'Crumb & Co.'}</p>
  </div>;
}
