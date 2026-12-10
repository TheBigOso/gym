#!/usr/bin/env node
/**
 * Release build settings guard (GYM-246). EAS runs it before installing packages on every cloud build
 * (package.json "eas-build-pre-install"), so a store build with the server switch on can never ship half set up.
 * It reads only the environment (eas.json build profile env plus the EAS environment variables), prints host names
 * and yes or no answers, and never prints a key.
 *
 * Usage (also by hand before `eas build`):
 *   node scripts/check-release-env.js [profile]      profile defaults to EAS_BUILD_PROFILE, else "local"
 *
 * Rules when EXPO_PUBLIC_USE_SERVER is 1:
 * - EXPO_PUBLIC_SUPABASE_URL is https://<ref>.supabase.co (or another https address).
 * - EXPO_PUBLIC_SUPABASE_ANON_KEY is set and is a publishable key: never a secret key (sb_secret_...) and never a
 *   legacy JWT whose role is service_role.
 * - EXPO_PUBLIC_API_URL is https.
 * - react-native-url-polyfill is in package.json, or GYMBRO_ALLOW_NO_URL_POLYFILL=1 says a phone build was tested
 *   without it. Supabase's guide for React Native loads it in src/server/client.ts; it is NOT approved yet (see
 *   docs/runbooks/go-live.md, part 7).
 * Rules for the production profile, always:
 * - EXPO_PUBLIC_TEST_BUILD is empty (no test code in a store build).
 * - EXPO_PUBLIC_USE_SERVER is 1 (Ryan's go-live: the switch is on in release builds).
 *
 * Exit code 0 when the settings are fine, 1 when not.
 */

const { Buffer } = require('buffer');
const fs = require('fs');
const path = require('path');

const profile = process.argv[2] || process.env.EAS_BUILD_PROFILE || 'local';
const env = process.env;
const problems = [];
const notes = [];

function host(url) {
  try {
    return new URL(url).host;
  } catch {
    return '(not an address)';
  }
}

function isHttps(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !!u.hostname;
  } catch {
    return false;
  }
}

/** True when the value looks like a server key that must never be in the app. */
function isSecretKey(key) {
  if (/^sb_secret_/i.test(key)) return true;
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1].replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
      if (payload && payload.role === 'service_role') return true;
    } catch {
      // Not a JWT payload: not a legacy key, fine.
    }
  }
  return false;
}

const serverOn = (env.EXPO_PUBLIC_USE_SERVER || '') === '1';
notes.push(`profile ${profile}, server switch ${serverOn ? 'on' : 'off'}`);

if (profile === 'production') {
  if ((env.EXPO_PUBLIC_TEST_BUILD || '') !== '') problems.push('EXPO_PUBLIC_TEST_BUILD must be empty in a production build');
  if (!serverOn) problems.push('EXPO_PUBLIC_USE_SERVER must be 1 in the production profile (eas.json)');
}

if (serverOn) {
  const url = (env.EXPO_PUBLIC_SUPABASE_URL || '').trim();
  const key = (env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim();
  const api = (env.EXPO_PUBLIC_API_URL || '').trim();
  if (!url) problems.push('EXPO_PUBLIC_SUPABASE_URL is empty (EAS environment variable, docs/runbooks/go-live.md part 7)');
  else if (!isHttps(url)) problems.push(`EXPO_PUBLIC_SUPABASE_URL must be https (host ${host(url)})`);
  else notes.push(`Supabase host ${host(url)}`);
  if (!key) problems.push('EXPO_PUBLIC_SUPABASE_ANON_KEY is empty (EAS environment variable, the publishable key)');
  else if (isSecretKey(key)) problems.push('EXPO_PUBLIC_SUPABASE_ANON_KEY is a SECRET key. Use the publishable key, and rotate the secret key now.');
  else notes.push(`publishable key set (${/^sb_publishable_/.test(key) ? 'sb_publishable' : 'legacy anon'})`);
  if (!api) problems.push('EXPO_PUBLIC_API_URL is empty (eas.json build profile env)');
  else if (!isHttps(api)) problems.push(`EXPO_PUBLIC_API_URL must be https (host ${host(api)})`);
  else notes.push(`api host ${host(api)}`);

  let deps = {};
  try {
    deps = JSON.parse(fs.readFileSync(path.join(path.dirname(require.main.filename), '..', 'package.json'), 'utf8')).dependencies || {};
  } catch {
    problems.push('could not read package.json');
  }
  if (!deps['react-native-url-polyfill'] && env.GYMBRO_ALLOW_NO_URL_POLYFILL !== '1') {
    problems.push(
      'react-native-url-polyfill is not installed (not approved yet). Approve and install it (docs/runbooks/go-live.md part 7), ' +
        'or set GYMBRO_ALLOW_NO_URL_POLYFILL=1 after a phone build was tested signing in without it.',
    );
  }
}

for (const n of notes) console.log(`release env: ${n}`);
if (problems.length) {
  for (const p of problems) console.error(`release env: FAIL ${p}`);
  process.exit(1);
}
console.log('release env: ok');
