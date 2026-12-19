import assert from 'node:assert/strict';
import test from 'node:test';
import { hashChangedPassword, validateChangedPassword, verifyStoredPassword } from './passwords.ts';

async function legacySha256(password: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

test('verifies legacy demo-hash without changing stored value', async () => {
  const stored = 'demo-hash:weak existing value';
  assert.equal(await verifyStoredPassword(stored, 'weak existing value'), true);
  assert.equal(await verifyStoredPassword(stored, 'wrong value'), false);
  assert.equal(stored, 'demo-hash:weak existing value');
});

test('verifies arbitrary legacy SHA-256 from submitted password', async () => {
  const password = 'not-in-any-fixed-dictionary';
  const stored = await legacySha256(password);
  assert.equal(await verifyStoredPassword(stored, password), true);
  assert.equal(await verifyStoredPassword(stored, 'different'), false);
});

test('hashes changed passwords with versioned PBKDF2 parameters and random salt', async () => {
  const first = await hashChangedPassword('A strong passphrase 2026!');
  const second = await hashChangedPassword('A strong passphrase 2026!');
  const firstParts = first.split('$');
  assert.deepEqual(firstParts.slice(0, 2), ['pbkdf2-sha256', '310000']);
  assert.equal(Buffer.from(firstParts[2], 'base64').byteLength, 16);
  assert.notEqual(first, second);
  assert.equal(await verifyStoredPassword(first, 'A strong passphrase 2026!'), true);
  assert.equal(await verifyStoredPassword(first, 'wrong password'), false);
});

test('change policy accepts boundaries and rejects invalid or derived values', () => {
  const identifiers = ['Mitra Sukses', 'owner@example.com', '081234567890'];
  assert.doesNotThrow(() => validateChangedPassword('StrongPass12', identifiers));
  assert.doesNotThrow(() => validateChangedPassword('x'.repeat(128), identifiers));
  for (const password of [
    'x'.repeat(11),
    'x'.repeat(129),
    '            ',
    'password',
    'mitrawahyubeef',
    'owner',
    'owner@example.com',
    '081234567890',
    'mitrasukses',
  ]) assert.throws(() => validateChangedPassword(password, identifiers));
});
