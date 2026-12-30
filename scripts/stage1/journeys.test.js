import process from 'node:process';
import { expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import * as service from '../../src/services/supabase/index.js';

let client;
vi.mock('../../src/services/supabase/client.js', () => ({ getSupabase: () => client }));

// Only Auth is substituted. Exercise the real HTTP client, adapters, RPCs and RLS.
function actor(n) {
  const id = '00000000-0000-4000-8000-00000000000' + n;
  client = createClient('http://127.0.0.1:3000', 'synthetic', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch(url, options) {
        const headers = new Headers(options.headers);
        headers.delete('authorization');
        headers.set('x-fixture', id);
        return fetch(String(url).replace('/rest/v1/', '/'), { ...options, headers });
      },
    },
  });
  client.auth.getSession = async () => ({ data: { session: { user: { id } } } });
}

it.runIf(process.env.TIBU_SYNTHETIC === '1')('runs buyer, seller and reviewer services against the upgraded fixture', async () => {
  actor(2);
  const [thread] = await service.listMyThreads({ as: 'customer' });
  expect(thread.productName).toBe('Product no longer available');
  actor(5);
  expect(await service.getThread(thread.id)).toBeNull();
  actor(1);
  const [inbox] = await service.listMyThreads({ as: 'seller' });
  expect(inbox.id).toBe(thread.id);
  await service.sendMessage({ threadId: inbox.id, body: 'Still available to help' });
  actor(2);
  const history = await service.getThread(thread.id, { as: 'customer' });
  expect(history.messages).toHaveLength(2);
  await service.markThreadRead(thread.id);
  const [top] = await service.listNotifications({ limit: 1 });
  const rest = await service.listNotifications({ before: top });
  expect(rest.length).toBeGreaterThan(0);
  expect(rest.some(n => n.id === top.id)).toBe(false);
  await service.markNotificationsRead([top.id]);
  expect((await service.listNotifications())[0].readAt).toBeTruthy();
  actor(4);
  const shop = await service.submitForReview('2026-12-07-v1');
  expect(shop.status).toBe('pending');
  actor(3);
  const queue = await service.listApplications({ status: 'pending' });
  expect(queue.some(row => row.businessId === shop.id)).toBe(true);
  await service.decideApplication({ businessId: shop.id, action: 'approve' });
  actor(4);
  expect((await service.getMyBusiness()).status).toBe('approved');
}, 20000);
