module.exports = function (api) {
  // The test flag changes the output, so Babel's config cache must vary with it.
  api.cache.using(() => process.env.EXPO_PUBLIC_TEST_BUILD ?? '');
  return {
    presets: ['babel-preset-expo'],
    plugins: ['./build-tools/inline-test-flag'],
  };
};
