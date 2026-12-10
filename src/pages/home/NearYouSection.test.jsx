import { expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { useBusinessSearch } from '../../queries/catalog';
import { useSearchOrigin } from '../../stores/location';
import NearYouSection from './NearYouSection.jsx';

vi.mock('../../queries/catalog', () => ({
  useBusinessSearch: vi.fn(() => ({ data: [], isPending: false, isError: false })),
}));
vi.mock('../../stores/location', () => ({ useSearchOrigin: vi.fn() }));

function render() {
  return renderToStaticMarkup(
    <MemoryRouter><NearYouSection /></MemoryRouter>,
  );
}

it('shows the Near you empty state when an origin is set and no businesses are nearby', () => {
  vi.mocked(useSearchOrigin).mockReturnValue({ lat: 19.0596, lng: 72.8295 });

  const html = render();

  expect(html).toContain('aria-label="Near you"');
  expect(html).toContain('Nothing near you yet — more shops are joining.');
  expect(html).toContain('Try a different location or expand your search.');
});

it('hides Near you and disables its search when there is no origin', () => {
  vi.mocked(useSearchOrigin).mockReturnValue(null);

  expect(render()).toBe('');
  expect(useBusinessSearch).toHaveBeenLastCalledWith({ sort: 'distance', limit: 8 }, { enabled: false });
});
