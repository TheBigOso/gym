/**
 * Ids made on the device (GYM-18.6). Every row the app writes gets its uuid here, before it is saved
 * or sent, and keeps it on the server. Sending the same row twice then hits the same id, so a retry
 * can never make a second copy.
 */

type CryptoLike = {
  randomUUID?: () => string;
  getRandomValues?: <T extends ArrayBufferView>(array: T) => T;
};

function randomBytes(): Uint8Array {
  const bytes = new Uint8Array(16);
  const c = (globalThis as { crypto?: CryptoLike }).crypto;
  if (c?.getRandomValues) {
    c.getRandomValues(bytes);
  } else {
    // Older phones without crypto: time plus Math.random. Still unique enough for one person's rows.
    const now = Date.now();
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256) ^ ((now / 2 ** (i % 6 * 8)) & 0xff);
  }
  return bytes;
}

/** A random uuid (version 4), the shape Postgres `uuid` columns take. */
export function newId(): string {
  const c = (globalThis as { crypto?: CryptoLike }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  const b = randomBytes();
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isId(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value);
}
