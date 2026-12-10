// Replaces process.env.EXPO_PUBLIC_TEST_BUILD and process.env.EXPO_PUBLIC_USE_SERVER with their values at build
// time in EVERY bundle, the web server bundle included (Expo inlines EXPO_PUBLIC_ variables only in client
// bundles). The minifier then drops the branches that cannot run and their require() calls:
// - no test code ships in a release (GYM-93.3);
// - with the server switch off, no server code (supabase-js, the sync layer) is in any bundle (server wave 2,
//   src/server/gate.ts).
// - EXPO_PUBLIC_MODEL_SOURCE decides whether the top 50 models are bundled (GYM-241, src/exercises/model-source.ts):
//   a server build carries none of the 72 MB.
// - GYM_ADMOB_PACKAGE (GYM-42.5) is not read from the environment: it is '1' only when
//   react-native-google-mobile-ads is installed, so src/plan/ads-native.ts loads the AdMob file only then.
const INLINED = ['EXPO_PUBLIC_TEST_BUILD', 'EXPO_PUBLIC_USE_SERVER', 'EXPO_PUBLIC_MODEL_SOURCE'];

function admobInstalled() {
  try {
    require.resolve('react-native-google-mobile-ads/package.json');
    return '1';
  } catch {
    return '';
  }
}
const COMPUTED = { GYM_ADMOB_PACKAGE: admobInstalled() };

module.exports = function inlineBuildFlags({ types: t }) {
  return {
    name: 'inline-build-flags',
    visitor: {
      MemberExpression(path) {
        const name = INLINED.find((n) => path.matchesPattern(`process.env.${n}`));
        const computed = name ? undefined : Object.keys(COMPUTED).find((n) => path.matchesPattern(`process.env.${n}`));
        if (!name && !computed) return;
        if (path.parentPath.isAssignmentExpression() && path.parent.left === path.node) return;
        path.replaceWith(t.stringLiteral(name ? (process.env[name] ?? '') : COMPUTED[computed]));
      },
    },
  };
};
