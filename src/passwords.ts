const PBKDF2_VERSION = 'pbkdf2-sha256';
const PBKDF2_ITERATIONS = 310_000;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
const encoder = new TextEncoder();

function bytesToBase64(bytes: Uint8Array) {
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value: string) {
  try {
    const binary = atob(value);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}

function bytesToHex(bytes: Uint8Array) {
  return [...bytes].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function equalBytes(left: Uint8Array, right: Uint8Array) {
  if (left.byteLength !== right.byteLength) return false;
  let mismatch = 0;
  for (let index = 0; index < left.byteLength; index += 1) mismatch |= left[index] ^ right[index];
  return mismatch === 0;
}

async function derivePbkdf2(password: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const safeSalt = new Uint8Array(salt);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: safeSalt, iterations }, key, KEY_BYTES * 8);
  return new Uint8Array(bits);
}

export async function hashChangedPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_VERSION}$${PBKDF2_ITERATIONS}$${bytesToBase64(salt)}$${bytesToBase64(derived)}`;
}

export async function verifyStoredPassword(storedHash: string | undefined, submittedPassword: string) {
  if (!storedHash) return false;

  if (storedHash.startsWith('demo-hash:')) {
    const expected = encoder.encode(storedHash.slice('demo-hash:'.length));
    return equalBytes(expected, encoder.encode(submittedPassword));
  }

  if (/^[a-f0-9]{64}$/i.test(storedHash)) {
    const digest = await crypto.subtle.digest('SHA-256', encoder.encode(submittedPassword));
    return bytesToHex(new Uint8Array(digest)).toLowerCase() === storedHash.toLowerCase();
  }

  const [version, iterationsRaw, saltRaw, derivedRaw, ...extra] = storedHash.split('$');
  if (version !== PBKDF2_VERSION || extra.length || iterationsRaw !== String(PBKDF2_ITERATIONS)) return false;
  const salt = base64ToBytes(saltRaw ?? '');
  const expected = base64ToBytes(derivedRaw ?? '');
  if (!salt || salt.byteLength !== SALT_BYTES || !expected || expected.byteLength !== KEY_BYTES) return false;
  const actual = await derivePbkdf2(submittedPassword, salt, PBKDF2_ITERATIONS);
  return equalBytes(expected, actual);
}

const KNOWN_DEFAULT_PASSWORDS = new Set(['password', 'minbeef', 'mitrawahyubeef', 'wahyubeef']);

function normalizedIdentifier(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function validateChangedPassword(password: string, identifiers: Array<string | undefined>) {
  if (password.length < 12 || password.length > 128) throw new Error('Password baru harus 12-128 karakter');
  if (!password.trim()) throw new Error('Password baru tidak boleh hanya berisi spasi');
  const normalizedPassword = normalizedIdentifier(password);
  if (KNOWN_DEFAULT_PASSWORDS.has(password.toLowerCase()) || KNOWN_DEFAULT_PASSWORDS.has(normalizedPassword)) {
    throw new Error('Password baru tidak boleh memakai password default/demo');
  }
  const derivedValues = identifiers.flatMap((identifier) => {
    const raw = String(identifier ?? '').trim().toLowerCase();
    const localPart = raw.includes('@') ? raw.split('@', 1)[0] : '';
    return [raw, normalizedIdentifier(raw), localPart, normalizedIdentifier(localPart)];
  }).filter(Boolean);
  if (derivedValues.includes(password.toLowerCase()) || derivedValues.includes(normalizedPassword)) {
    throw new Error('Password baru tidak boleh berasal dari identitas akun');
  }
}
