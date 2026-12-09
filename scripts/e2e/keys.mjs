// Makes a fresh ES256 signing key for one local end to end run and prints shell lines to stdout:
//   E2E_JWT_KEYS   the private key as a one item JWK array (Supabase Auth's GOTRUE_JWT_KEYS)
//   E2E_JWKS       the public key set (PostgREST's PGRST_JWT_SECRET)
//   E2E_ANON_KEY   a long lived token with role anon (the app's publishable key in this stand-in)
//   E2E_SERVICE_KEY a long lived token with role service_role (the api's SUPABASE_SECRET_KEY)
// Node standard library only. Nothing is written to disk by this script; start.sh keeps the output in a 0600 file
// under the run folder and removes it on stop. Never commit the output.
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto';

const issuer = process.argv[2] || 'http://127.0.0.1:8240/auth/v1';
const kid = randomUUID();
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const priv = { ...privateKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig', key_ops: ['sign', 'verify'] };
const pub = { ...publicKey.export({ format: 'jwk' }), kid, alg: 'ES256', use: 'sig', key_ops: ['verify'] };

const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
function token(role) {
  const now = Math.floor(Date.now() / 1000);
  const head = b64({ alg: 'ES256', typ: 'JWT', kid });
  const body = b64({ iss: issuer, role, iat: now, exp: now + 60 * 60 * 24 * 30 });
  const sig = sign('sha256', Buffer.from(`${head}.${body}`), { key: privateKey, dsaEncoding: 'ieee-p1363' });
  return `${head}.${body}.${sig.toString('base64url')}`;
}

const q = (s) => `'${s.replace(/'/g, `'\\''`)}'`;
console.log(`E2E_JWT_KEYS=${q(JSON.stringify([priv]))}`);
console.log(`E2E_JWKS=${q(JSON.stringify({ keys: [pub] }))}`);
console.log(`E2E_ANON_KEY=${q(token('anon'))}`);
console.log(`E2E_SERVICE_KEY=${q(token('service_role'))}`);
