// A small stand-in for Supabase Storage, for the local end to end stack only (GYM-222). Supabase publishes Storage
// as a Docker image, not as a release binary, so this covers just the calls the app and the api make:
//   POST   /object/<bucket>/<path>         upload (raw body; x-upsert false only)
//   DELETE /object/<bucket>                remove {"prefixes": [paths]}
//   POST   /object/sign/<bucket>           signed links {"expiresIn": seconds, "paths": [paths]}
//   GET    /object/sign/<bucket>/<path>?token=...   the file behind a signed link
// Like Supabase Storage, every database step runs as the caller's role with their token's claims, so the
// storage.objects row level security rules from the repo's migrations decide (service_role bypasses them). The
// bucket's size limit and allowed types are checked as Storage does. Files are kept under $E2E_RUN/storage.
// Node standard library only; the database is reached through psql. Binds 127.0.0.1.
// Usage: node storage.mjs <port>   with STORAGE_DB_URI (a login that may SET ROLE to anon, authenticated and
// service_role: the stand-in's authenticator), E2E_JWKS (the public key set) and STORAGE_ROOT.
import { execFile } from 'node:child_process';
import { createHmac, createPublicKey, randomBytes, timingSafeEqual, verify } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

const port = Number(process.argv[2]);
const dbUri = process.env.STORAGE_DB_URI || '';
const root = path.resolve(process.env.STORAGE_ROOT || '');
if (!port || !dbUri || !process.env.STORAGE_ROOT || !process.env.E2E_JWKS) {
  console.error('usage: STORAGE_DB_URI=... E2E_JWKS=... STORAGE_ROOT=... node storage.mjs <port>');
  process.exit(2);
}
const keys = new Map(JSON.parse(process.env.E2E_JWKS).keys.map((k) => [k.kid, createPublicKey({ key: k, format: 'jwk' })]));
// Signed links are signed with a key made at start, so they last only as long as this process.
const linkKey = randomBytes(32);
const ROLES = new Set(['anon', 'authenticated', 'service_role']);
const MAX_BODY = 50 * 1024 * 1024;

class Refusal extends Error {
  constructor(http, statusCode, error, message) {
    super(message);
    Object.assign(this, { http, statusCode, error });
  }
}

/** The verified claims of the request's bearer token (ES256, the stand-in's own key), or a refusal. */
function claimsOf(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Refusal(400, '403', 'Unauthorized', 'Invalid JWT');
  let head, body;
  try {
    head = JSON.parse(Buffer.from(parts[0], 'base64url'));
    body = JSON.parse(Buffer.from(parts[1], 'base64url'));
  } catch {
    throw new Refusal(400, '403', 'Unauthorized', 'Invalid JWT');
  }
  const key = keys.get(head.kid);
  const good =
    head.alg === 'ES256' &&
    key &&
    verify('sha256', Buffer.from(`${parts[0]}.${parts[1]}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(parts[2], 'base64url'));
  if (!good) throw new Refusal(400, '403', 'Unauthorized', 'Invalid JWT');
  if (typeof body.exp === 'number' && body.exp < Date.now() / 1000) throw new Refusal(400, '403', 'Unauthorized', 'jwt expired');
  if (!ROLES.has(body.role)) throw new Refusal(400, '403', 'Unauthorized', 'Invalid JWT');
  return body;
}

/** Runs one statement as the caller (their role and claims, row level security on); returns psql's output. */
function asCaller(claims, statement, vars = {}) {
  const sql = [
    'begin;',
    "select set_config('request.jwt.claims', :'claims', true) \\g /dev/null",
    `set local role ${claims.role};`, // one of ROLES, checked in claimsOf
    statement,
    'commit;',
  ].join('\n');
  const args = ['-X', '-q', '-At', '-v', 'ON_ERROR_STOP=1', '-v', `claims=${JSON.stringify(claims)}`];
  for (const [k, v] of Object.entries(vars)) args.push('-v', `${k}=${v}`);
  args.push(dbUri);
  return new Promise((resolve, reject) => {
    const child = execFile('psql', args, { timeout: 15000 }, (err, stdout, stderr) => {
      if (err) reject(new Error(String(stderr || err.message).trim()));
      else resolve(stdout.trim());
    });
    child.stdin.end(sql);
  });
}

function dbRefusal(e) {
  const text = e.message || '';
  if (/row-level security/i.test(text)) return new Refusal(400, '403', 'Unauthorized', 'new row violates row-level security policy');
  if (/duplicate key/i.test(text)) return new Refusal(400, '409', 'Duplicate', 'The resource already exists');
  console.error('database:', text);
  return new Refusal(500, '500', 'internal', 'Internal Server Error');
}

/** Bucket and object name from the rest of the path, refusing anything that could leave the file folder. */
function splitPath(rest, needName = true) {
  const segs = rest.split('/').filter((s) => s !== '').map((s) => decodeURIComponent(s));
  if (segs.some((s) => s === '.' || s === '..' || s.includes('\0') || s.includes('\\'))) throw new Refusal(400, '400', 'InvalidKey', 'Invalid key');
  const [bucket, ...nameParts] = segs;
  if (!bucket || (needName && nameParts.length === 0)) throw new Refusal(400, '400', 'InvalidKey', 'Invalid key');
  return { bucket, name: nameParts.join('/') };
}

function fileOf(bucket, name) {
  const file = path.resolve(root, bucket, name);
  if (!file.startsWith(root + path.sep)) throw new Refusal(400, '400', 'InvalidKey', 'Invalid key');
  return file;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Refusal(413, '413', 'Payload too large', 'The object exceeded the maximum allowed size'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sign(bucket, name, expiresIn) {
  const body = Buffer.from(JSON.stringify({ url: `${bucket}/${name}`, exp: Math.floor(Date.now() / 1000) + expiresIn })).toString('base64url');
  return `${body}.${createHmac('sha256', linkKey).update(body).digest('base64url')}`;
}

function checkLink(token, bucket, name) {
  const [body, mac] = String(token || '').split('.');
  if (!body || !mac) return false;
  const want = createHmac('sha256', linkKey).update(body).digest();
  const got = Buffer.from(mac, 'base64url');
  if (got.length !== want.length || !timingSafeEqual(got, want)) return false;
  const data = JSON.parse(Buffer.from(body, 'base64url'));
  return data.url === `${bucket}/${name}` && data.exp >= Date.now() / 1000;
}

async function upload(req, rest) {
  const claims = claimsOf(req);
  const { bucket, name } = splitPath(rest);
  if (String(req.headers['x-upsert'] || 'false') !== 'false') throw new Refusal(400, '400', 'NotSupported', 'upsert is not in the stand-in');
  const bytes = await readBody(req);
  const mime = String(req.headers['content-type'] || 'application/octet-stream').split(';')[0].trim();
  // Storage reads the bucket's own settings with its own rights, not the caller's.
  const row = await asCaller({ role: 'service_role' },
    "select coalesce(file_size_limit, -1) || '|' || coalesce(array_to_string(allowed_mime_types, ','), '') from storage.buckets where id = :'bucket';",
    { bucket });
  if (!row) throw new Refusal(400, '404', 'Bucket not found', 'Bucket not found');
  const [limit, types] = row.split('|');
  if (Number(limit) >= 0 && bytes.length > Number(limit)) throw new Refusal(400, '413', 'Payload too large', 'The object exceeded the maximum allowed size');
  if (types && !types.split(',').includes(mime)) throw new Refusal(400, '415', 'invalid_mime_type', `mime type ${mime} is not supported`);
  const file = fileOf(bucket, name);
  let id;
  try {
    id = await asCaller(claims,
      "insert into storage.objects (bucket_id, name, owner, metadata) values (:'bucket', :'name', nullif(:'sub', '')::uuid, jsonb_build_object('mimetype', :'mime', 'size', :'size'::bigint)) returning id;",
      { bucket, name, sub: claims.sub || '', mime, size: String(bytes.length) });
  } catch (e) {
    throw dbRefusal(e);
  }
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, bytes);
  await writeFile(file + '.type', mime);
  return { Id: id, Key: `${bucket}/${name}` };
}

async function remove(req, rest) {
  const claims = claimsOf(req);
  const { bucket } = splitPath(rest, false);
  const body = JSON.parse((await readBody(req)).toString() || '{}');
  const paths = Array.isArray(body.prefixes) ? body.prefixes.map(String) : [];
  let out;
  try {
    out = await asCaller(claims,
      "with d as (delete from storage.objects where bucket_id = :'bucket' and name in (select jsonb_array_elements_text(:'paths'::jsonb)) returning name, id) select coalesce(json_agg(json_build_object('name', name, 'id', id, 'bucket_id', :'bucket')), '[]') from d;",
      { bucket, paths: JSON.stringify(paths) });
  } catch (e) {
    throw dbRefusal(e);
  }
  const removed = JSON.parse(out);
  for (const r of removed) {
    const file = fileOf(bucket, r.name);
    await rm(file, { force: true });
    await rm(file + '.type', { force: true });
  }
  return removed;
}

async function signMany(req, rest) {
  const claims = claimsOf(req);
  const { bucket } = splitPath(rest, false);
  const body = JSON.parse((await readBody(req)).toString() || '{}');
  const paths = Array.isArray(body.paths) ? body.paths.map(String) : [];
  const expiresIn = Math.max(1, Math.min(Number(body.expiresIn) || 60, 60 * 60 * 24 * 365));
  let out;
  try {
    out = await asCaller(claims,
      "select coalesce(json_agg(o.name), '[]') from storage.objects o where o.bucket_id = :'bucket' and o.name in (select jsonb_array_elements_text(:'paths'::jsonb));",
      { bucket, paths: JSON.stringify(paths) });
  } catch (e) {
    throw dbRefusal(e);
  }
  const visible = new Set(JSON.parse(out));
  return paths.map((p) =>
    visible.has(p)
      ? { error: null, path: p, signedURL: `/object/sign/${bucket}/${p.split('/').map(encodeURIComponent).join('/')}?token=${sign(bucket, p, expiresIn)}` }
      : { error: 'Either the object does not exist or you do not have access to it', path: p, signedURL: null });
}

async function download(req, res, rest, query) {
  const { bucket, name } = splitPath(rest);
  if (!checkLink(query.get('token'), bucket, name)) throw new Refusal(400, '400', 'InvalidSignature', 'invalid signature');
  const file = fileOf(bucket, name);
  let bytes, mime;
  try {
    bytes = await readFile(file);
    mime = (await readFile(file + '.type')).toString();
  } catch {
    throw new Refusal(400, '404', 'not_found', 'Object not found');
  }
  res.writeHead(200, { 'content-type': mime, 'content-length': bytes.length, 'cache-control': 'no-cache' });
  res.end(bytes);
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://storage');
    const p = url.pathname;
    try {
      let answer;
      if (req.method === 'GET' && p.startsWith('/object/sign/')) return await download(req, res, p.slice('/object/sign/'.length), url.searchParams);
      if (req.method === 'POST' && p.startsWith('/object/sign/')) answer = await signMany(req, p.slice('/object/sign/'.length));
      else if (req.method === 'POST' && p.startsWith('/object/')) answer = await upload(req, p.slice('/object/'.length));
      else if (req.method === 'DELETE' && p.startsWith('/object/')) answer = await remove(req, p.slice('/object/'.length));
      else if (req.method === 'GET' && p === '/status') answer = { ok: true };
      else throw new Refusal(404, '404', 'not_found', `${req.method} ${p} is not in the stand-in`);
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(JSON.stringify(answer));
    } catch (e) {
      const r = e instanceof Refusal ? e : (console.error(e), new Refusal(500, '500', 'internal', 'Internal Server Error'));
      if (!res.headersSent) res.writeHead(r.http, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ statusCode: r.statusCode, error: r.error, message: r.message }));
    }
  })
  .listen(port, '127.0.0.1', () => console.log(`storage stand-in on 127.0.0.1:${port}, files in ${root}`));
