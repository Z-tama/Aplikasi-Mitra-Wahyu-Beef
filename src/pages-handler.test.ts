import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/api/v1/[[path]].ts';
import { createSeedState } from './seed.ts';

const TEST_AUTH_SECRET = 'test-secret-minimum-32-characters';

async function authorizationFor(userId: string) {
  const issuedAt = Date.now();
  const nonce = crypto.randomUUID();
  const payload = `${userId}.${issuedAt}.${nonce}`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(TEST_AUTH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const raw = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const signature = btoa(String.fromCharCode(...new Uint8Array(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `Bearer ${payload}.${signature}`;
}

function d1WithState(state: ReturnType<typeof createSeedState>) {
  let writes = 0;
  const db = {
    prepare() {
      return {
        bind() { return this; },
        async first() { return { value: JSON.stringify(state) }; },
        async run() { writes += 1; return {}; },
      };
    },
  };
  return { db, writes: () => writes };
}

test('request JSON menolak Content-Type selain application/json', async () => {
  const response = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ identifier: 'admin@frozen.local', password: 'password' }),
    }),
    env: { AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);

  assert.equal(response.status, 415);
  assert.deepEqual(await response.json(), { error: 'Content-Type harus application/json' });
});

test('JSON Content-Length di atas 64 KiB ditolak sebelum parsing body', async () => {
  const body = new ReadableStream({ pull(controller) { controller.enqueue(new TextEncoder().encode('{}')); controller.close(); } });
  const request = new Request('https://mitra.wahyubeef.id/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Content-Length': String(64 * 1024 + 1) },
    body,
    duplex: 'half',
  } as RequestInit);

  const response = await onRequest({ request, env: { AUTH_SECRET: TEST_AUTH_SECRET } } as never);
  assert.equal(response.status, 413);
  assert.deepEqual(await response.json(), { error: 'Ukuran JSON maksimal 64 KiB' });
});

test('JSON stream yang melewati 64 KiB ditolak saat chunk overflow', async () => {
  const chunk = new Uint8Array(40 * 1024).fill(32);
  const body = new ReadableStream({ start(controller) { controller.enqueue(chunk); controller.enqueue(chunk); controller.close(); } });
  const request = new Request('https://mitra.wahyubeef.id/api/v1/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body, duplex: 'half',
  } as RequestInit);

  const response = await onRequest({ request, env: { AUTH_SECRET: TEST_AUTH_SECRET } } as never);
  assert.equal(response.status, 413);
});

test('JSON rusak mengembalikan pesan 400 stabil', async () => {
  const response = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{rusak',
    }),
    env: { AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);

  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: 'JSON tidak valid' });
});

test('error internal disamarkan dengan requestId tetapi HttpError eksplisit tetap utuh', async () => {
  const brokenDb = {
    prepare() {
      return { bind() { return this; }, async first() { return { value: '{rusak' }; }, async all() { return { results: [] }; }, async run() { return {}; } };
    },
    async batch() { return []; },
  };
  const internalResponse = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/auth/me', { headers: { Authorization: 'Bearer invalid' } }),
    env: { DB: brokenDb, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);
  assert.equal(internalResponse.status, 500);
  const internal = await internalResponse.json() as { error?: string; requestId?: string };
  assert.equal(internal.error, 'Internal server error');
  assert.match(internal.requestId ?? '', /^[0-9a-f-]{36}$/i);
  assert.equal(JSON.stringify(internal).includes('rusak'), false);

  const explicitResponse = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/auth/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier: 'none', password: 'wrong' }),
    }),
    env: { AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);
  assert.equal(explicitResponse.status, 401);
  assert.deepEqual(await explicitResponse.json(), { error: 'Kredensial tidak valid' });
});

test('response same-origin dan OPTIONS tidak mengirim wildcard CORS', async () => {
  for (const request of [
    new Request('https://mitra.wahyubeef.id/api/v1/missing'),
    new Request('https://mitra.wahyubeef.id/api/v1/auth/login', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } }),
  ]) {
    const response = await onRequest({ request, env: { AUTH_SECRET: TEST_AUTH_SECRET } } as never);
    assert.notEqual(response.headers.get('access-control-allow-origin'), '*');
    assert.equal(response.headers.has('access-control-allow-origin'), false);
  }
});

test('token bearer tanpa signature valid ditolak', async () => {
  const state = createSeedState();
  const admin = state.users.find((user) => user.role === 'super_admin');
  assert.ok(admin);
  const d1 = d1WithState(state);

  const response = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/auth/me', {
      headers: { Authorization: `Bearer ${admin.id}.1700000000000.forged` },
    }),
    env: { DB: d1.db, AUTH_SECRET: 'test-secret-minimum-32-characters' },
  } as never);

  assert.equal(response.status, 401);
});

test('auth/me dan snapshot tidak membocorkan passwordHash', async () => {
  const state = createSeedState();
  const admin = state.users.find((user) => user.role === 'super_admin');
  if (!admin) throw new Error('Fixture admin tidak tersedia');
  admin.passwordHash = 'sensitive-existing-hash';
  const d1 = d1WithState(state);
  const authorization = await authorizationFor(admin.id);

  for (const path of ['/auth/me', '/snapshot']) {
    const response = await onRequest({
      request: new Request(`https://mitra.wahyubeef.id/api/v1${path}`, { headers: { Authorization: authorization } }),
      env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
    } as never);
    assert.equal(response.status, 200);
    assert.equal((await response.text()).includes('passwordHash'), false, `${path} tidak boleh mengirim passwordHash`);
  }
});

test('GET snapshot tidak menulis ulang state D1', async () => {
  const state = createSeedState();
  const admin = state.users.find((user) => user.role === 'super_admin');
  assert.ok(admin);
  const d1 = d1WithState(state);

  const response = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/snapshot', {
      headers: { Authorization: await authorizationFor(admin.id) },
    }),
    env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);

  assert.equal(response.status, 200);
  assert.equal(d1.writes(), 0, 'request baca tidak boleh menulis JSON state penuh ke D1');
});

function persistentD1(initialState: ReturnType<typeof createSeedState>, hooks?: {
  beforeChunkWrite?: (key: string, rows: Map<string, string>) => Promise<void>;
  beforeChunkDelete?: (keepPrefix: string, rows: Map<string, string>) => Promise<void>;
  afterChunkDelete?: (keepPrefix: string, rows: Map<string, string>) => void;
  rejectLikeDelete?: boolean;
  afterStateRead?: () => Promise<void>;
  beforePointerCas?: () => Promise<void>;
}) {
  const rows = new Map<string, string>([['state', JSON.stringify(initialState)]]);
  let batchQueue = Promise.resolve<unknown>(undefined);
  const db = {
    batch(statements: { run(): Promise<unknown> }[]) {
      const operation = batchQueue.then(async () => {
        const snapshot = new Map(rows);
        try {
          const results = [];
          for (const statement of statements) results.push(await statement.run());
          return results;
        } catch (error) {
          rows.clear();
          for (const [key, value] of snapshot) rows.set(key, value);
          throw error;
        }
      });
      batchQueue = operation.then(() => undefined, () => undefined);
      return operation;
    },
    prepare(sql: string) {
      let values: unknown[] = [];
      return {
        bind(...nextValues: unknown[]) { values = nextValues; return this; },
        async first() {
          if (sql.includes('ON CONFLICT(key) DO UPDATE SET value=CAST(value AS INTEGER)+1')) {
            const key = String(values[0]);
            const nextValue = rows.has(key) ? String(Number(rows.get(key)) + 1) : '1';
            rows.set(key, nextValue);
            return { value: nextValue };
          }
          if (sql.startsWith('UPDATE app_state')) {
            await hooks?.beforePointerCas?.();
            const [nextValue, key, expectedValue] = values.map(String);
            if (rows.get(key) !== expectedValue) return null;
            rows.set(key, nextValue);
            return { value: nextValue };
          }
          const result = rows.has(String(values[0])) ? { value: rows.get(String(values[0])) } : null;
          if (String(values[0]) === 'state') await hooks?.afterStateRead?.();
          return result;
        },
        async all() {
          if (hooks?.rejectLikeDelete && /\b(?:LIKE|GLOB)\b/i.test(sql)) throw new Error('D1_ERROR: LIKE or GLOB pattern too complex: SQLITE_ERROR');
          const lowerBound = String(values[0]);
          const upperBound = String(values[1]);
          return { results: [...rows].filter(([key]) => key >= lowerBound && key < upperBound).sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => ({ value })) };
        },
        async run() {
          if (sql.startsWith('INSERT')) {
            const key = String(values[0]);
            if (key.startsWith('state:chunk:')) await hooks?.beforeChunkWrite?.(key, rows);
            if (!sql.startsWith('INSERT OR REPLACE') && rows.has(key)) throw new Error('D1_ERROR: UNIQUE constraint failed: app_state.key');
            rows.set(key, String(values[1]));
          }
          if (sql.startsWith('DELETE FROM')) {
            if (hooks?.rejectLikeDelete && /\b(?:LIKE|GLOB)\b/i.test(sql)) throw new Error('D1_ERROR: LIKE or GLOB pattern too complex: SQLITE_ERROR');
            const lowerBound = String(values[0] ?? '');
            if (sql.includes('WHERE key = ?')) {
              rows.delete(lowerBound);
            } else {
              await hooks?.beforeChunkDelete?.(lowerBound, rows);
              const upperBound = String(values[1]);
              for (const key of rows.keys()) if (key >= lowerBound && key < upperBound) rows.delete(key);
              hooks?.afterChunkDelete?.(lowerBound, rows);
            }
          }
          return {};
        },
      };
    },
  };
  return { db, rows };
}

function profileUploadFixture() {
  const state = createSeedState();
  const partner = state.partners[0];
  const user = state.users.find((item) => item.id === partner.userId);
  if (!user) throw new Error('Fixture mitra tidak tersedia');
  const d1 = persistentD1(state);
  const puts: { key: string; contentType?: string; body: ArrayBuffer }[] = [];
  const uploads = {
    async put(key: string, body: ArrayBuffer, options?: { httpMetadata?: { contentType?: string } }) {
      puts.push({ key, body, contentType: options?.httpMetadata?.contentType });
    },
    async get() { return null; },
    async delete() {},
  };
  return { user, d1, uploads, puts };
}

const imageSamples = {
  jpeg: new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]),
  png: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
  webp: new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x04, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]),
};

test('upload profil mendeteksi JPEG PNG WebP dan menyimpan MIME serta ekstensi kanonis', async () => {
  for (const [kind, bytes] of Object.entries(imageSamples)) {
    const fixture = profileUploadFixture();
    const response = await onRequest({
      request: new Request('https://mitra.wahyubeef.id/api/v1/profile/photo', {
        method: 'POST',
        headers: { Authorization: await authorizationFor(fixture.user.id), 'Content-Type': kind === 'jpeg' ? 'image/jpeg' : `image/${kind}` },
        body: bytes,
      }),
      env: { DB: fixture.d1.db, UPLOADS: fixture.uploads, AUTH_SECRET: TEST_AUTH_SECRET },
    } as never);
    assert.equal(response.status, 201, `${kind}: ${await response.clone().text()}`);
    assert.equal(fixture.puts[0]?.contentType, kind === 'jpeg' ? 'image/jpeg' : `image/${kind}`);
    assert.match(fixture.puts[0]?.key ?? '', new RegExp(`\\.${kind === 'jpeg' ? 'jpg' : kind}$`));
  }
});

test('upload profil menolak SVG HTML dan MIME yang tidak cocok magic byte', async () => {
  const cases = [
    { type: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"></svg>' },
    { type: 'image/jpeg', body: '<html>not image</html>' },
    { type: 'image/png', body: imageSamples.jpeg },
  ];
  for (const item of cases) {
    const fixture = profileUploadFixture();
    const response = await onRequest({
      request: new Request('https://mitra.wahyubeef.id/api/v1/profile/photo', {
        method: 'POST', headers: { Authorization: await authorizationFor(fixture.user.id), 'Content-Type': item.type }, body: item.body,
      }),
      env: { DB: fixture.d1.db, UPLOADS: fixture.uploads, AUTH_SECRET: TEST_AUTH_SECRET },
    } as never);
    assert.equal(response.status, 400);
    assert.equal(fixture.puts.length, 0);
  }
});

test('upload profil di atas 1 MiB ditolak 413 dari Content-Length dan stream overflow', async () => {
  for (const request of [
    new Request('https://mitra.wahyubeef.id/api/v1/profile/photo', {
      method: 'POST', headers: { 'Content-Type': 'image/jpeg', 'Content-Length': String(1024 * 1024 + 1) }, body: imageSamples.jpeg,
    }),
    new Request('https://mitra.wahyubeef.id/api/v1/profile/photo', {
      method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array(1024 * 1024 + 1).fill(0xff),
    }),
  ]) {
    const fixture = profileUploadFixture();
    request.headers.set('Authorization', await authorizationFor(fixture.user.id));
    const response = await onRequest({ request, env: { DB: fixture.d1.db, UPLOADS: fixture.uploads, AUTH_SECRET: TEST_AUTH_SECRET } } as never);
    assert.equal(response.status, 413);
    assert.equal(fixture.puts.length, 0);
  }
});

test('role warehouse tidak boleh membuat atau merevisi order', async () => {
  const state = createSeedState();
  const warehouse = state.users.find((user) => user.role === 'warehouse');
  const order = state.orders.find((item) => item.status === 'pending');
  const product = state.products[0];
  if (!warehouse || !order || !product) throw new Error('Fixture authorization tidak tersedia');
  const d1 = persistentD1(state);
  const authorization = await authorizationFor(warehouse.id);

  const requests = [
    new Request('https://mitra.wahyubeef.id/api/v1/orders', {
      method: 'POST',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ partnerId: order.partnerId, shippingAddress: 'Alamat uji', items: [{ productId: product.id, qty: 1 }] }),
    }),
    new Request(`https://mitra.wahyubeef.id/api/v1/orders/${order.id}/revise`, {
      method: 'PATCH',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ productId: product.id, qty: 1 }] }),
    }),
  ];

  for (const request of requests) {
    const response = await onRequest({ request, env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET } } as never);
    assert.equal(response.status, 403);
  }
});

test('PATCH status menyimpan state besar sebagai chunk dan dapat dibaca kembali', async () => {
  const state = createSeedState();
  (state as unknown as Record<string, unknown>).reproPadding = 'x'.repeat(2_100_000);
  const admin = state.users.find((user) => user.role === 'super_admin');
  const order = state.orders.find((item) => item.status === 'pending');
  if (!admin || !order) throw new Error('Fixture admin/order pending tidak tersedia');
  const d1 = persistentD1(state);
  const authorization = await authorizationFor(admin.id);

  const patchResponse = await onRequest({
    request: new Request(`https://mitra.wahyubeef.id/api/v1/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'confirmed' }),
    }),
    env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);

  assert.equal(patchResponse.status, 200);
  const manifest = JSON.parse(d1.rows.get('state') ?? '{}') as { __chunkedState?: string; chunks?: number };
  assert.ok(manifest.__chunkedState);
  assert.ok((manifest.chunks ?? 0) > 1);
  const chunkValues = [...d1.rows].filter(([key]) => key.startsWith(`${manifest.__chunkedState}:`)).map(([, value]) => value);
  assert.equal(chunkValues.length, manifest.chunks);
  assert.ok(chunkValues.every((value) => value.length <= 400_000));

  const snapshotResponse = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/snapshot', { headers: { Authorization: authorization } }),
    env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);
  assert.equal(snapshotResponse.status, 200);
  const snapshot = await snapshotResponse.json() as ReturnType<typeof createSeedState>;
  assert.equal(snapshot.orders.find((item) => item.id === order.id)?.status, 'confirmed');
});

test('mutation state besar tidak memakai LIKE atau GLOB untuk cleanup chunk', async () => {
  const state = createSeedState();
  (state as unknown as Record<string, unknown>).reproPadding = 'x'.repeat(2_100_000);
  const admin = state.users.find((user) => user.role === 'super_admin');
  const order = state.orders.find((item) => item.status === 'pending');
  if (!admin || !order) throw new Error('Fixture admin/order pending tidak tersedia');
  const d1 = persistentD1(state, { rejectLikeDelete: true });

  const response = await onRequest({
    request: new Request(`https://mitra.wahyubeef.id/api/v1/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { Authorization: await authorizationFor(admin.id), 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'confirmed' }),
    }),
    env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);

  assert.equal(response.status, 200);
});

test('membaca state chunk besar tidak memakai LIKE atau GLOB', async () => {
  const state = createSeedState();
  (state as unknown as Record<string, unknown>).reproPadding = 'x'.repeat(2_100_000);
  const admin = state.users.find((user) => user.role === 'super_admin');
  const order = state.orders.find((item) => item.status === 'pending');
  if (!admin || !order) throw new Error('Fixture admin/order pending tidak tersedia');
  const seed = persistentD1(state);
  const authorization = await authorizationFor(admin.id);

  const patchResponse = await onRequest({
    request: new Request(`https://mitra.wahyubeef.id/api/v1/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'confirmed' }),
    }),
    env: { DB: seed.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);
  assert.equal(patchResponse.status, 200);

  const d1 = persistentD1(createSeedState(), { rejectLikeDelete: true });
  d1.rows.clear();
  for (const [key, value] of seed.rows) d1.rows.set(key, value);

  const snapshotResponse = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/snapshot', {
      headers: { Authorization: authorization },
    }),
    env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);
  assert.equal(snapshotResponse.status, 200, `loadState harus bisa membaca chunk tanpa LIKE/GLOB, dapat: ${await snapshotResponse.text()}`);
});

test('dua mutation paralel pada order berbeda sama-sama tersimpan', async () => {
  const state = createSeedState();
  const admin = state.users.find((user) => user.role === 'super_admin');
  const orders = state.orders.slice(0, 2);
  if (!admin || orders.length < 2) throw new Error('Fixture admin/dua order tidak tersedia');

  let reads = 0;
  let releaseReads!: () => void;
  const bothRead = new Promise<void>((resolve) => { releaseReads = resolve; });
  const d1 = persistentD1(state, {
    async afterStateRead() {
      reads += 1;
      if (reads < 3) return;
      if (reads === 4) releaseReads();
      await bothRead;
    },
  });
  const authorization = await authorizationFor(admin.id);
  const patchStatus = (orderId: string) => onRequest({
    request: new Request(`https://mitra.wahyubeef.id/api/v1/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'confirmed' }),
    }),
    env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);

  const responses = await Promise.all(orders.map((order) => patchStatus(order.id)));
  assert.deepEqual(responses.map((response) => response.status), [200, 200]);

  const manifest = JSON.parse(d1.rows.get('state') ?? '{}') as { __chunkedState?: string; chunks?: number };
  assert.ok(manifest.__chunkedState);
  const serialized = [...d1.rows]
    .filter(([key]) => key.startsWith(`${manifest.__chunkedState}:`))
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([, value]) => value)
    .join('');
  const persisted = JSON.parse(serialized) as ReturnType<typeof createSeedState>;
  assert.equal(persisted.orders.find((order) => order.id === orders[0].id)?.status, 'confirmed');
  assert.equal(persisted.orders.find((order) => order.id === orders[1].id)?.status, 'confirmed');
});

function loginRequest(identifier: string, password: string, ip = '203.0.113.10') {
  return new Request('https://mitra.wahyubeef.id/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
    body: JSON.stringify({ identifier, password }),
  });
}

async function attemptLogin(d1: ReturnType<typeof persistentD1>, identifier: string, password: string, ip = '203.0.113.10') {
  return onRequest({ request: loginRequest(identifier, password, ip), env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET, ALLOW_DEMO_LOGIN: 'true' } } as never);
}

test('login keenam identifier dan IP sama ditolak 429 dengan Retry-After', async () => {
  const d1 = persistentD1(createSeedState());
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const response = await attemptLogin(d1, 'admin@frozen.local', 'wrong');
    assert.equal(response.status, 401);
  }

  const blocked = await attemptLogin(d1, 'admin@frozen.local', 'wrong');
  assert.equal(blocked.status, 429);
  assert.match(blocked.headers.get('retry-after') ?? '', /^(?:[1-9]|[1-5][0-9]|60)$/);
  assert.equal([...d1.rows.keys()].some((key) => key.includes('admin@frozen.local')), false);
});

test('login salah user dikenal dan tidak dikenal memberi response sama', async () => {
  const d1 = persistentD1(createSeedState());
  const known = await attemptLogin(d1, 'admin@frozen.local', 'wrong', '203.0.113.11');
  const unknown = await attemptLogin(d1, 'unknown@example.test', 'wrong', '203.0.113.12');

  assert.equal(known.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(await known.json(), await unknown.json());
});

test('login sukses menghapus hanya counter identifier dan IP', async () => {
  const d1 = persistentD1(createSeedState());
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    assert.equal((await attemptLogin(d1, 'admin@frozen.local', 'wrong', '203.0.113.13')).status, 401);
  }

  const success = await attemptLogin(d1, 'admin@frozen.local', 'password', '203.0.113.13');
  assert.equal(success.status, 200, await success.clone().text());
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    assert.equal((await attemptLogin(d1, 'admin@frozen.local', 'wrong', '203.0.113.13')).status, 401);
  }
  assert.equal((await attemptLogin(d1, 'admin@frozen.local', 'wrong', '203.0.113.13')).status, 429);
  assert.ok([...d1.rows].some(([key, value]) => key.startsWith('rate:login:ip:') && Number(value) >= 12));
});

test('login membatasi 31 percobaan per IP lintas identifier', async () => {
  const d1 = persistentD1(createSeedState());
  for (let attempt = 1; attempt <= 30; attempt += 1) {
    const response = await attemptLogin(d1, `unknown-${attempt}@example.test`, 'wrong', '203.0.113.14');
    assert.equal(response.status, 401, `attempt ${attempt}`);
  }

  const blocked = await attemptLogin(d1, 'unknown-31@example.test', 'wrong', '203.0.113.14');
  assert.equal(blocked.status, 429);
  assert.ok(blocked.headers.has('retry-after'));
});

test('dua mutation paralel tidak meninggalkan manifest yang kehilangan chunk', async () => {
  const state = createSeedState();
  (state as unknown as Record<string, unknown>).reproPadding = 'x'.repeat(2_100_000);
  const admin = state.users.find((user) => user.role === 'super_admin');
  const order = state.orders.find((item) => item.status === 'pending');
  if (!admin || !order) throw new Error('Fixture admin/order pending tidak tersedia');

  const d1 = persistentD1(state);
  const authorization = await authorizationFor(admin.id);
  const patchStatus = (status: string) => onRequest({
    request: new Request(`https://mitra.wahyubeef.id/api/v1/orders/${order.id}/status`, {
      method: 'PATCH',
      headers: { Authorization: authorization, 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    }),
    env: { DB: d1.db, AUTH_SECRET: TEST_AUTH_SECRET },
  } as never);

  const [firstResponse, secondResponse] = await Promise.all([patchStatus('confirmed'), patchStatus('in_production')]);
  assert.equal(firstResponse.status, 200);
  assert.equal(secondResponse.status, 200);

  const manifest = JSON.parse(d1.rows.get('state') ?? '{}') as { __chunkedState?: string; chunks?: number };
  assert.ok(manifest.__chunkedState);
  const activeChunks = [...d1.rows.keys()].filter((key) => key.startsWith(`${manifest.__chunkedState}:`));
  assert.equal(activeChunks.length, manifest.chunks, 'manifest aktif harus selalu memiliki semua chunk');
});
