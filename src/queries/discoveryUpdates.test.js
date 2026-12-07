import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDiscoveryUpdates } from './discoveryUpdates.js';
import { qk } from './keys.js';

const test = vi.hoisted(() => ({
  effect: null,
  refresh: vi.fn(),
  subscribe: vi.fn(),
}));

vi.mock('react', () => ({ useEffect: (effect) => { test.effect = effect; } }));
vi.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ invalidateQueries: test.refresh }),
}));
vi.mock('../services/index.js', () => ({
  loadAccountDeletionService: async () => ({ watchDiscoveryRevision: test.subscribe }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe('seller removal discovery refresh', () => {
  it('invalidates open catalog views and threads on revision updates and refocus', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('window', { setInterval, clearInterval });
    const document = new EventTarget();
    document.hidden = false;
    vi.stubGlobal('document', document);
    const unsubscribe = vi.fn();
    test.subscribe.mockImplementation((refresh, onStatus) => {
      onStatus(true);
      return unsubscribe;
    });

    useDiscoveryUpdates();
    const cleanup = test.effect();
    await Promise.resolve();
    const [onRevision] = test.subscribe.mock.calls[0];
    test.refresh.mockClear();

    onRevision();
    expect(test.refresh).toHaveBeenCalledTimes(1);
    const [{ predicate }] = test.refresh.mock.calls[0];
    for (const queryKey of [
      qk.businesses({}), qk.products({}), qk.business('seller'), qk.product('item'),
      qk.threads('customer'), qk.thread('open'), qk.myThread('seller'),
    ]) {
      expect(predicate({ queryKey })).toBe(true);
    }
    expect(predicate({ queryKey: qk.me })).toBe(false);

    document.dispatchEvent(new Event('visibilitychange'));
    expect(test.refresh).toHaveBeenCalledTimes(2);
    cleanup();
    expect(unsubscribe).toHaveBeenCalledOnce();
  });
});
