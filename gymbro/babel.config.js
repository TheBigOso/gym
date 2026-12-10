module.exports = function (api) {
  // The test flag, the server switch, the model source (GYM-241) and whether the AdMob package is installed
  // (GYM-42.5) change the output, so Babel's config cache must vary with them.
  let admob = '';
  try {
    require.resolve('react-native-google-mobile-ads/package.json');
    admob = 'admob';
  } catch {}
  api.cache.using(() => `${process.env.EXPO_PUBLIC_TEST_BUILD ?? ''}|${process.env.EXPO_PUBLIC_USE_SERVER ?? ''}|${process.env.EXPO_PUBLIC_MODEL_SOURCE ?? ''}|${admob}`);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['./build-tools/inline-test-flag'],
  };
};
