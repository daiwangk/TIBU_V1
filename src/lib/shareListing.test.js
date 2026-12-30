import { afterEach, expect, it, vi } from 'vitest';
import { toast } from 'sonner';
import { shareListing } from './shareListing.js';
vi.mock('sonner', () => ({ toast: vi.fn() }));

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

it.each(['AbortError', 'NotAllowedError', 'success'])('native share outcome %s', async name => {
  const writeText = vi.fn();
  vi.stubEnv('VITE_SITE_URL', 'https://example.invalid');
  vi.stubGlobal('window', { location: { pathname: '/p/a' } });
  vi.stubGlobal('navigator', { share: async () => {
    if (name !== 'success') throw new DOMException('test', name);
  }, clipboard: { writeText } });
  await shareListing('Sample');
  if (name === 'NotAllowedError') {
    expect(writeText).toHaveBeenCalledWith('https://example.invalid/p/a');
    expect(toast).toHaveBeenCalledWith('Link copied to clipboard');
  } else {
    expect(writeText).not.toHaveBeenCalled();
    expect(toast).not.toHaveBeenCalled();
  }
});
