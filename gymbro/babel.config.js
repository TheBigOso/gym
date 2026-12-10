module.exports = function (api) {
  // The test flag, the server switch and the model source (GYM-241) change the output, so Babel's config cache must vary with them.
  // Installing expo-notifications turns the push code on (GYM-244), so whether it is installed is part of the key too.
  const { pushPackage } = require('./build-tools/inline-test-flag');
  api.cache.using(() => `${process.env.EXPO_PUBLIC_TEST_BUILD ?? ''}|${process.env.EXPO_PUBLIC_USE_SERVER ?? ''}|${process.env.EXPO_PUBLIC_MODEL_SOURCE ?? ''}|${pushPackage()}`);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['./build-tools/inline-test-flag'],
  };
};
