#!/usr/bin/env node
// Store build guard (GYM-245). Plain Node, no packages.
//
// Checks app.json and eas.json against the store build rules:
// - development and preview carry the test build flag with the server switch off (same as today's builds);
// - production never carries the test flag, has the server switch on and loads models from storage;
// - every permission reason is filled in, in plain words, with no dashes Ryan does not want;
// - the EAS link (slug, owner, projectId) is unchanged.
// For a production build it also refuses the PLACEHOLDER app name and ids, and on EAS servers it refuses a build with
// no Supabase address or publishable key (they come from the EAS "production" environment, never from a file).
//
// Usage:
//   node build-tools/check-store-config.js                       the always-on checks (CI runs this on every change)
//   node build-tools/check-store-config.js --profile production  also the production-only checks
// On EAS it runs as the eas-build-pre-install hook in package.json and reads EAS_BUILD_PROFILE.
/* global __dirname */
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const args = process.argv.slice(2);
const flagAt = args.indexOf('--profile');
const profile = flagAt >= 0 ? args[flagAt + 1] : process.env.EAS_BUILD_PROFILE || '';
const onEas = process.env.EAS_BUILD === 'true';

const fails = [];
const notes = [];
const fail = (m) => fails.push(m);

const readJson = (name) => JSON.parse(fs.readFileSync(path.join(root, name), 'utf8'));
const app = readJson('app.json').expo;
const eas = readJson('eas.json');
const pkg = readJson('package.json');

// The project is linked to EAS (eas init): changing these breaks the link.
if (app.slug !== 'gymbro') fail(`app.json slug must stay "gymbro" (linked EAS project), found "${app.slug}"`);
if (app.owner !== 'thebigosos-team') fail(`app.json owner must stay "thebigosos-team", found "${app.owner}"`);
if (!app.extra || !app.extra.eas || app.extra.eas.projectId !== 'a0ca400a-272a-4dc8-aaad-8f844505f4ad') fail('app.json extra.eas.projectId changed');

// Version and build numbers. With appVersionSource "remote" EAS keeps the build numbers; these seed the first build.
if (!/^\d+\.\d+\.\d+$/.test(app.version || '')) fail('app.json version must look like 1.0.0');
if (!/^\d+$/.test((app.ios && app.ios.buildNumber) || '')) fail('app.json ios.buildNumber must be a whole number as text');
if (!Number.isInteger(app.android && app.android.versionCode)) fail('app.json android.versionCode must be a whole number');

// Permission reasons: iOS shows these words in its permission box.
const plist = (app.ios && app.ios.infoPlist) || {};
for (const key of ['NSCameraUsageDescription', 'NSPhotoLibraryUsageDescription', 'NSPhotoLibraryAddUsageDescription', 'NSContactsUsageDescription']) {
  const text = plist[key];
  if (typeof text !== 'string' || text.trim().length < 20) fail(`app.json ios.infoPlist.${key} is missing or too short`);
  else if (/[\u2013\u2014\u00a7]/.test(text)) fail(`app.json ios.infoPlist.${key} has an em dash, en dash or section symbol`);
}
const perms = (app.android && app.android.permissions) || [];
for (const p of ['android.permission.CAMERA', 'android.permission.READ_CONTACTS', 'android.permission.POST_NOTIFICATIONS']) {
  if (!perms.includes(p)) fail(`app.json android.permissions is missing ${p}`);
}

// Build profiles and their switches.
const builds = eas.build || {};
const env = (name) => (builds[name] && builds[name].env) || {};
for (const name of ['development', 'preview', 'production']) if (!builds[name]) fail(`eas.json has no "${name}" build profile`);
for (const name of ['development', 'preview']) {
  if (env(name).EXPO_PUBLIC_TEST_BUILD !== '1') fail(`eas.json ${name}: EXPO_PUBLIC_TEST_BUILD must be "1"`);
  if (env(name).EXPO_PUBLIC_USE_SERVER) fail(`eas.json ${name}: the server switch must stay off (empty)`);
}
const prod = env('production');
if ('EXPO_PUBLIC_TEST_BUILD' in prod) fail('eas.json production must not set EXPO_PUBLIC_TEST_BUILD at all');
if (prod.EXPO_PUBLIC_USE_SERVER !== '1') fail('eas.json production: EXPO_PUBLIC_USE_SERVER must be "1"');
if (prod.EXPO_PUBLIC_MODEL_SOURCE !== 'storage') fail('eas.json production: EXPO_PUBLIC_MODEL_SOURCE must be "storage"');
for (const [name, b] of Object.entries(builds)) {
  for (const k of Object.keys(b.env || {})) {
    if (/SERVICE|SECRET|PASSWORD|TOKEN/i.test(k)) fail(`eas.json ${name}: ${k} looks like a secret; secrets never go in the app`);
  }
}

// Profile checks.
const placeholder = /placeholder/i;
const hasDevClient = Boolean((pkg.dependencies || {})['expo-dev-client']);
if (profile === 'production') {
  if (placeholder.test(app.name || '')) fail('production: app.json name is still the PLACEHOLDER (Ryan has not chosen the app name)');
  if (placeholder.test((app.ios && app.ios.bundleIdentifier) || '')) fail('production: ios.bundleIdentifier is still the PLACEHOLDER');
  if (placeholder.test((app.android && app.android.package) || '')) fail('production: android.package is still the PLACEHOLDER');
  if (process.env.EXPO_PUBLIC_TEST_BUILD) fail('production: EXPO_PUBLIC_TEST_BUILD is set in the build environment');
  if (onEas) {
    for (const k of ['EXPO_PUBLIC_SUPABASE_URL', 'EXPO_PUBLIC_SUPABASE_ANON_KEY', 'EXPO_PUBLIC_API_URL']) {
      if (!process.env[k]) fail(`production: ${k} is empty; add it to the EAS "production" environment (eas env:create)`);
    }
  }
} else if (profile.startsWith('development')) {
  if (!hasDevClient) fail(`${profile}: expo-dev-client is not installed (waits on Ryan's package approval; see docs/changes/GYM-245-store-builds.md)`);
}
if (!hasDevClient) notes.push('expo-dev-client is not installed yet, so the development profile cannot build (preview and production can).');

const result = { profile: profile || '(none)', onEas, fails, notes };
console.log(JSON.stringify(result, null, 2));
process.exit(fails.length ? 1 : 0);
