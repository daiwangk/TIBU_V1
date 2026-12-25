import { Heart, Search } from 'lucide-react';
import EmptyState from '../../../../components/ui/EmptyState';
import ErrorState from '../../../../components/ui/ErrorState';
import { screens } from './catalog';

const empty=[
  ['No new products yet','Browse all products to find local makers.'],
  ['No results','Try a shorter search or remove your filters.'],
  ['No matches here','Remove the filters to see more in this category.'],
  ['Product unavailable','Browse similar products from local businesses.'],
  ['No products yet','Explore other shops near you.'],
  ['Nothing saved yet','Tap the heart on a product or shop to keep it here.'],
  ['No activity yet','Browse products and save your favourites.'],
  ['No products yet','Open your shop to add your first product.'],
];
export default function Feedback({page,state,retry,go}) {
  const [title,text]=empty[page];
  const clear=page===1||page===2;
  if (state==='Loading') return <div className="u-loading" aria-busy="true" role="status" aria-label={'Loading '+screens[page]}>
    <div/><div className="u-grid">{[0,1,2,3].map(i=><div key={i}/>)}</div></div>;
  return <div className="u-feedback">{state==='Error' ?
    <ErrorState message={'Couldn’t load '+screens[page]+'. Check your connection and try again.'} onRetry={retry}/> :
    <EmptyState title={title} text={text} icon={page===5?<Heart/>:<Search/>}
      action={{label:clear?'Clear filters':page===7?'Seller home':'Browse products',onClick:clear||page===7?retry:()=>go(1)}}/>}</div>;
}
