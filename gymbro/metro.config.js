// Metro config (GYM-238): the defaults from Expo, plus .glb so the bundled 3D models of the top 50 exercises load as assets.
// Later the models come from server storage (Ryan's plan) and this line can go.
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glb');

// Phones: Metro picks the "require" build of three (build/three.cjs), which calls Node's process.emitWarning and
// crashes in React Native ("undefined is not a function"). Point every import of 'three' at the ES module build,
// the one the web already uses, so phones, the web and the GLTF loader share one copy of three.
const threeModule = path.join(__dirname, 'node_modules', 'three', 'build', 'three.module.js');
// AdMob (GYM-42.5): react-native-google-mobile-ads waits for Ryan's approval. While it is not installed, it
// resolves to an empty module, so a development bundle (which keeps src/plan/ads-admob.tsx even though the
// build flag never runs it) still builds; ads-admob.tsx then reports no ad module and the placeholders stay.
// Release bundles drop that file entirely (build-tools/inline-test-flag.js). Once installed this does nothing.
let admobInstalled = true;
try {
  require.resolve('react-native-google-mobile-ads/package.json', { paths: [__dirname] });
} catch {
  admobInstalled = false;
}
const defaultResolve = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'three') return { type: 'sourceFile', filePath: threeModule };
  if (!admobInstalled && moduleName === 'react-native-google-mobile-ads') return { type: 'empty' };
  return defaultResolve ? defaultResolve(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
