/**
 * The server build flag (server wave 2). The only src/server module, with auth.ts, that screens and stores may
 * import (check-sync.py step 2).
 *
 * build-tools/inline-test-flag.js writes the value of EXPO_PUBLIC_USE_SERVER into every bundle at build time. Inside
 * this file that makes `serverBuild` the constant false with the switch off, but the minifier does not follow an
 * imported constant across files: a store that writes `serverBuild ? require('./server') : null` still pulls the
 * whole server layer (supabase-js included) into a switch-off bundle (found by s6, check-sync.py step 4).
 *
 * So a store loads its server adapter with the env test written inline, which the build replaces with a literal,
 * and keeps its stand-in while `live` is null:
 *   const live: typeof import('./server') | null = process.env.EXPO_PUBLIC_USE_SERVER === '1'
 *     ? // eslint-disable-next-line @typescript-eslint/no-require-imports
 *       require('./server')
 *     : null;
 * Use `serverBuild` only for plain run-time choices that load no server module.
 * and still checks isServerOn() (src/server/switch.ts) at run time inside the adapter, because a server build
 * with a half-filled .env stays on the stand-ins too.
 */
export const serverBuild = process.env.EXPO_PUBLIC_USE_SERVER === '1';
