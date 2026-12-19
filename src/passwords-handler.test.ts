import assert from 'node:assert/strict';
import test from 'node:test';
import { onRequest } from '../functions/api/v1/[[path]].ts';
import { createSeedState } from './seed.ts';
import { verifyStoredPassword } from './passwords.ts';

const AUTH_SECRET = 'test-secret-minimum-32-characters';

async function authorizationFor(userId: string) {
  const issuedAt = Date.now();
  const nonce = crypto.randomUUID();
  const payload = `${userId}.${issuedAt}.${nonce}`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(AUTH_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const raw = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const signature = btoa(String.fromCharCode(...new Uint8Array(raw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `Bearer ${payload}.${signature}`;
}

function stateDb(initialState: ReturnType<typeof createSeedState>) {
  const rows = new Map<string, string>([['state', JSON.stringify(initialState)]]);
  const db = {
    async batch(statements: Array<{ run(): Promise<unknown> }>) { return Promise.all(statements.map((statement) => statement.run())); },
    prepare(sql: string) {
      let values: unknown[] = [];
      return {
        bind(...next: unknown[]) { values = next; return this; },
        async first() {
          if (sql.startsWith('UPDATE app_state')) {
            const [nextValue, key, expected] = values.map(String);
            if (rows.get(key) !== expected) return null;
            rows.set(key, nextValue);
            return { value: nextValue };
          }
          const value = rows.get(String(values[0]));
          return value === undefined ? null : { value };
        },
        async all() {
          const [lower, upper] = values.map(String);
          return { results: [...rows].filter(([key]) => key >= lower && key < upper).sort().map(([, value]) => ({ value })) };
        },
        async run() {
          if (sql.startsWith('INSERT')) rows.set(String(values[0]), String(values[1]));
          if (sql.startsWith('DELETE')) {
            const [lower, upper] = values.map(String);
            for (const key of rows.keys()) if (key >= lower && key < upper) rows.delete(key);
          }
          return {};
        },
      };
    },
  };
  async function currentState() {
    const stored = JSON.parse(rows.get('state') ?? '{}') as { __chunkedState?: string; chunks?: number } | ReturnType<typeof createSeedState>;
    if (!('__chunkedState' in stored)) return stored as ReturnType<typeof createSeedState>;
    return JSON.parse([...rows].filter(([key]) => key.startsWith(`${stored.__chunkedState}:`)).sort().map(([, value]) => value).join('')) as ReturnType<typeof createSeedState>;
  }
  return { db, currentState };
}

async function sha256(password: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

test('production login accepts arbitrary legacy SHA-256 and does not migrate it', async () => {
  const state = createSeedState();
  const user = state.users.find((item) => item.status === 'active');
  assert.ok(user);
  const password = 'legacy-unlisted-password';
  const originalHash = await sha256(password);
  user.passwordHash = originalHash;
  const store = stateDb(state);
  const response = await onRequest({ request: new Request('https://mitra.wahyubeef.id/api/v1/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ identifier: user.email, password }) }), env: { DB: store.db, AUTH_SECRET } } as never);
  assert.equal(response.status, 200);
  assert.equal((await store.currentState()).users.find((item) => item.id === user.id)?.passwordHash, originalHash);
});

test('password change awaits PBKDF2 hash and stores only new versioned value', async () => {
  const state = createSeedState();
  const user = state.users.find((item) => item.role === 'partner');
  assert.ok(user);
  const currentPassword = 'weak legacy';
  user.passwordHash = `demo-hash:${currentPassword}`;
  const store = stateDb(state);
  const newPassword = 'Strong changed pass 2026!';
  const response = await onRequest({
    request: new Request('https://mitra.wahyubeef.id/api/v1/profile/password', {
      method: 'PATCH',
      headers: { Authorization: await authorizationFor(user.id), 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword: newPassword }),
    }),
    env: { DB: store.db, AUTH_SECRET },
  } as never);
  assert.equal(response.status, 200);
  const stored = (await store.currentState()).users.find((item) => item.id === user.id)?.passwordHash;
  assert.match(stored ?? '', /^pbkdf2-sha256\$310000\$/);
  assert.equal(await verifyStoredPassword(stored, newPassword), true);
});
