// A tiny stand-in for Supabase's gateway: one port, /auth/v1 goes to Supabase Auth, /rest/v1 to PostgREST and
// /storage/v1 to the Storage stand-in (storage.mjs, when its port is given), with the same path stripping and
// CORS answers the hosted gateway gives a browser app. Local tests only.
// Node standard library only. Binds 127.0.0.1.
// Usage: node proxy.mjs <port> <auth port> <rest port> [storage port]
// Test hook: while the file named in E2E_BLOCK_FILE exists every request is cut off (socket destroyed), the same
// thing a browser sees with no signal. The browser checks can also block the port themselves.
import { existsSync } from 'node:fs';
import http from 'node:http';

const [port, authPort, restPort, storagePort] = process.argv.slice(2).map(Number);
if (!port || !authPort || !restPort) {
  console.error('usage: node proxy.mjs <port> <auth port> <rest port>');
  process.exit(2);
}
const blockFile = process.env.E2E_BLOCK_FILE || '';
const routes = [
  ['/auth/v1', authPort],
  ['/rest/v1', restPort],
  ...(storagePort ? [['/storage/v1', storagePort]] : []),
];

function cors(req) {
  return {
    'access-control-allow-origin': req.headers.origin || '*',
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
    'access-control-allow-headers':
      req.headers['access-control-request-headers'] ||
      'authorization, apikey, content-type, prefer, x-client-info, accept-profile, content-profile, range',
    'access-control-expose-headers': 'content-range, content-location, x-total-count, x-supabase-api-version',
    'access-control-max-age': '600',
    vary: 'origin',
  };
}

http
  .createServer((req, res) => {
    if (blockFile && existsSync(blockFile)) {
      req.socket.destroy();
      return;
    }
    const hit = routes.find(([prefix]) => req.url === prefix || req.url.startsWith(prefix + '/') || req.url.startsWith(prefix + '?'));
    if (req.method === 'OPTIONS') {
      res.writeHead(hit ? 204 : 404, cors(req));
      res.end();
      return;
    }
    if (!hit) {
      res.writeHead(404, { 'content-type': 'application/json', ...cors(req) });
      res.end('{"message":"no route"}');
      return;
    }
    const [prefix, target] = hit;
    const path = req.url.slice(prefix.length) || '/';
    const headers = { ...req.headers, host: `127.0.0.1:${target}`, 'x-forwarded-host': req.headers.host, 'x-forwarded-proto': 'http', 'x-forwarded-prefix': prefix };
    // agent: false, one connection per request: a kept-alive socket the upstream had closed answered "socket hang up".
    const up = http.request({ agent: false, host: '127.0.0.1', port: target, method: req.method, path: path.startsWith('/') ? path : '/' + path, headers }, (r) => {
      const out = { ...r.headers, ...cors(req) };
      res.writeHead(r.statusCode || 502, out);
      r.pipe(res);
    });
    up.on('error', (e) => {
      if (!res.headersSent) res.writeHead(502, { 'content-type': 'application/json', ...cors(req) });
      res.end(JSON.stringify({ message: `upstream ${prefix}: ${e.message}` }));
    });
    req.pipe(up);
  })
  .listen(port, '127.0.0.1', () => console.log(`proxy on 127.0.0.1:${port} (/auth/v1 -> ${authPort}, /rest/v1 -> ${restPort}, /storage/v1 -> ${storagePort || 'none'})`));
