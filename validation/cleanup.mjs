import { randomBytes, randomUUID } from 'node:crypto';
import { appendFile, readFile, rm, writeFile } from 'node:fs/promises';

const devRef = 'lxsnktdqjwgiymlakwem';
const devOrigin = 'https://' + devRef + '.supabase.co';
const [operation, fixturePath] = process.argv.slice(2);
const runId = process.env.GITHUB_RUN_ID || '';
const runAttempt = process.env.GITHUB_RUN_ATTEMPT || '';
const run = runId + '-' + runAttempt;
const businessSlug = 'pr100-ci-' + run;
const fixtureEmail = (role) => businessSlug + '-' + role + '@example.invalid';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
let stage = 'validate-fixture-runner';

function check(condition) {
  if (!condition) throw new Error('Unexpected hosted fixture state.');
}

async function request(path, { key, method = 'GET', payload, missingOk = false } = {}) {
  const response = await fetch(devOrigin + path, {
    method,
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: payload ? JSON.stringify(payload) : undefined,
    redirect: 'error',
    signal: AbortSignal.timeout(12_000),
  });
  if (missingOk && response.status === 404) return null;
  check(response.ok);
  return response.status === 204 ? null : response.json();
}

function validateServiceKey(key) {
  const parts = /^eyJ[A-Za-z0-9_-]+[.]([A-Za-z0-9_-]+)[.][A-Za-z0-9_-]+$/.exec(key);
  check(parts);
  const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
  check(claims.role === 'service_role' && claims.ref === devRef);
}

async function removeUser(user, role, key) {
  const path = '/auth/v1/admin/users/' + user.id;
  const current = await request(path, { key, missingOk: true });
  if (!current) return;
  check(current.id === user.id && current.email === fixtureEmail(role)
    && current.app_metadata?.tibu_ci_fixture === run);
  await request(path, { key, method: 'DELETE', missingOk: true });
}

async function createUser(user, role, key) {
  const account = await request('/auth/v1/admin/users', {
    key,
    method: 'POST',
    payload: {
      id: user.id,
      email: user.email,
      password: user.password,
      email_confirm: true,
      user_metadata: { full_name: 'PR100 CI ' + role, signup_as: role },
      app_metadata: { tibu_ci_fixture: run },
    },
  });
  if (account?.id !== user.id && uuid.test(account?.id || '')) {
    await removeUser({ id: account.id }, role, key);
  }
  check(account?.id === user.id);
}

async function setup(key) {
  const disposableAccount = (role) => ({
    id: randomUUID(),
    email: fixtureEmail(role),
    password: randomBytes(24).toString('base64url'),
  });
  const fixture = {
    run,
    buyer: disposableAccount('buyer'),
    recovery: disposableAccount('recovery'),
    seller: disposableAccount('seller'),
    businessId: randomUUID(),
    businessSlug,
    businessName: 'PR100 CI Shop ' + run,
    threadId: randomUUID(),
  };
  // Save cleanup IDs before sending any write. The file stays on this runner.
  await writeFile(fixturePath, JSON.stringify(fixture), { mode: 0o600, flag: 'wx' });

  stage = 'select-dev-category';
  const [category] = await request('/rest/v1/categories?select=id&is_active=eq.true&order=sort_order,id&limit=1', { key });
  check(category?.id != null);

  stage = 'create-disposable-buyer';
  await createUser(fixture.buyer, 'buyer', key);
  stage = 'create-disposable-seller';
  await createUser(fixture.seller, 'seller', key);
  await createUser(fixture.recovery,'recovery',key);

  stage = 'set-buyer-location';
  const [buyer] = await request('/rest/v1/profiles?id=eq.' + fixture.buyer.id, {
    key,
    method: 'PATCH',
    payload: { home_locality: 'Mumbai', home_lat: 19.07598, home_lng: 72.87766 },
  });
  check(buyer?.id === fixture.buyer.id);

  stage = 'create-approved-listing';
  const now = new Date().toISOString();
  const [listing] = await request('/rest/v1/businesses', {
    key,
    method: 'POST',
    payload: {
      id: fixture.businessId,
      owner_id: fixture.seller.id,
      category_id: category.id,
      name: fixture.businessName,
      slug: fixture.businessSlug,
      description: 'Disposable hosted CI fixture',
      city: 'Mumbai',
      locality: 'Mumbai',
      lat: 19.07598,
      lng: 72.87766,
      status: 'approved',
      approved_at: now,
    },
  });
  check(listing?.id === fixture.businessId && listing.status === 'approved');

  stage = 'create-open-enquiry';
  await request('/rest/v1/enquiries', {
    key,
    method: 'POST',
    payload: { id: fixture.threadId, customer_id: fixture.buyer.id, business_id: fixture.businessId, status: 'open' },
  });
  stage = 'seed-earlier-seller-reply';
  await request('/rest/v1/enquiry_messages', {
    key,
    method: 'POST',
    payload: { enquiry_id: fixture.threadId, sender_id: fixture.seller.id, body: 'Earlier fixture reply' },
  });
  await appendFile(process.env.GITHUB_OUTPUT, 'thread_id=' + fixture.threadId + '\n');
  process.stdout.write('Created the disposable dev accounts, approved listing and open enquiry.\n');
}

async function cleanup(key) {
  const saved = await readFile(fixturePath, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return null;
    throw error;
  });
  if (!saved) return;
  stage = 'validate-tibu-dev-service-role-secret';
  validateServiceKey(key);
  stage = 'validate-cleanup-fixture';
  const fixture = JSON.parse(saved);
  check(fixture.run === run && fixture.businessSlug === businessSlug
    && ['buyer', 'seller','recovery'].every((role) => uuid.test(fixture[role]?.id || '')
      && fixture[role].email === fixtureEmail(role))
    && uuid.test(fixture.businessId) && uuid.test(fixture.threadId));

  // The enquiry survives seller deletion. Removing it also clears its fixture messages.
  let leftovers=0;
  const files=[['avatars',fixture.seller.id,fixture.businessId+'.png'],['business-media',fixture.businessId,'logo-qa.png']];
  const list=async(bucket,prefix)=>request('/storage/v1/object/list/'+bucket,{key,method:'POST',payload:{prefix:prefix+'/',limit:100}});
  for(const [bucket,prefix,name] of files){
    const objects=await list(bucket,prefix);
    process.stdout.write('Before fixture cleanup '+bucket+' objects '+objects.length+'\n');
    if(objects.some(x=>x.name===name)){leftovers++;await request('/storage/v1/object/'+bucket,{key,method:'DELETE',payload:{prefixes:[prefix+'/'+name]}});}
  }
  const users=await request('/rest/v1/profiles?select=id&id=eq.'+fixture.seller.id,{key});
  const biz=await request('/rest/v1/businesses?select=id&id=eq.'+fixture.businessId,{key});
  process.stdout.write('Before fixture cleanup seller profiles '+users.length+' listings '+biz.length+'\n');
  const recoveryLeft=await request('/auth/v1/admin/users/'+fixture.recovery.id,{key,missingOk:true});
  process.stdout.write('Recovery identity remaining before cleanup '+Number(!!recoveryLeft)+'\n');
  const removals = [
    ['enquiry', () => request('/rest/v1/enquiries?id=eq.' + fixture.threadId + '&customer_id=eq.' + fixture.buyer.id, { key, method: 'DELETE' })],
    ['listing', () => request('/rest/v1/businesses?id=eq.' + fixture.businessId + '&slug=eq.' + businessSlug, { key, method: 'DELETE' })],
    ['recovery', () => removeUser(fixture.recovery,'recovery',key)],
    ['buyer', () => removeUser(fixture.buyer, 'buyer', key)],
    ['seller', () => removeUser(fixture.seller, 'seller', key)],
  ];
  const failures = [];
  for (const [name, remove] of removals) {
    try {
      await remove();
    } catch {
      failures.push(name);
    }
  }
  stage = 'remove-disposable-' + failures.join('-');
  check(failures.length === 0);
  stage='verify-cleanup';
  for(const [bucket,prefix] of files)check((await list(bucket,prefix)).length===0);
  for(const role of ['buyer','seller'])check(!(await request('/auth/v1/admin/users/'+fixture[role].id,{key,missingOk:true})));
  for(const [table,id] of [['businesses',fixture.businessId],['enquiries',fixture.threadId],['profiles',fixture.buyer.id],['profiles',fixture.seller.id]]) check((await request('/rest/v1/'+table+'?select=id&id=eq.'+id,{key})).length===0);
  await rm(fixturePath);
  process.stdout.write('Verified zero users, profiles, listings, threads and media. Fallback object removals '+leftovers+'\n');
  process.stdout.write('Fallback cleanup verified. Automatic cleanup '+(leftovers===0&&users.length===0&&biz.length===0?'passed':'incomplete')+'\\n');
  if(recoveryLeft||leftovers||users.length||biz.length)await appendFile(process.env.GITHUB_OUTPUT,'automatic=no\n');
  else await appendFile(process.env.GITHUB_OUTPUT,'automatic=yes\n');
  process.stdout.write('Cleaned up the disposable dev fixture.\n');
}

try {
  check(process.env.GITHUB_ACTIONS === 'true' && /^\d+$/.test(runId) && /^\d+$/.test(runAttempt)
    && typeof fixturePath === 'string' && ['setup', 'cleanup'].includes(operation));
  const key = process.env.TIBU_DEV_SERVICE_ROLE_KEY?.trim() || '';
  delete process.env.TIBU_DEV_SERVICE_ROLE_KEY;
  if (operation === 'cleanup') {
    await cleanup(key);
  } else {
    stage = 'validate-tibu-dev-service-role-secret';
    validateServiceKey(key);
    await setup(key);
  }
} catch {
  process.stderr.write('Hosted fixture failed at ' + stage + '.\n');
  process.exitCode = 1;
}
