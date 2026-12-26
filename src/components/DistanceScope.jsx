import { useSearchParams } from 'react-router-dom';
import { useSearchOrigin } from '../stores/location';
import { distanceScope } from '../lib/distanceScope';

export default function DistanceScope() {
  const origin = useSearchOrigin();
  const [params, setParams] = useSearchParams();
  if (!origin) return null;
  const { radiusKm } = distanceScope(params.get('scope'), origin);
  return (
    <fieldset className="distance-scope">
      <legend className="sr-only">Search radius</legend>
      <span>Show me within</span>
      <div>
        {[2, 5, 10, 15, null].map(km => (
          <button type="button" key={km ?? 'city'} className="control-focus"
            aria-pressed={(radiusKm === undefined ? 15 : radiusKm) === km}
            onClick={() => setParams(current => {
              const next = new URLSearchParams(current);
              if (km === 15) next.delete('scope');
              else next.set('scope', km ?? 'city');
              return next;
            }, { replace: true })}>
            {km ? km + ' km' : 'Any distance'}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
