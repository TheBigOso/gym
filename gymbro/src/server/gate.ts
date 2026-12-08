/**
 * The server build flag (server wave 2). The only src/server module, with auth.ts, that screens and stores may
 * import (check-sync.py step 2).
 *
 * build-tools/inline-test-flag.js writes the value of EXPO_PUBLIC_USE_SERVER into every bundle at build time, so
 * with the switch off `serverBuild` is the constant false and the minifier drops every
 * `serverBuild ? require('./server') : null` branch with all the server code behind it (check-sync.py step 4).
 *
 * A store loads its server adapter like this, and keeps its stand-in while `live` is null:
 *   const live: typeof import('./server') | null = serverBuild
 *     ? // eslint-disable-next-line @typescript-eslint/no-require-imports
 *       require('./server')
 *     : null;
 * and still checks isServerOn() (src/server/switch.ts) at run time inside the adapter, because a server build
 * with a half-filled .env stays on the stand-ins too.
 */
export const serverBuild = process.env.EXPO_PUBLIC_USE_SERVER === '1';
