// Packages the app can use once Ryan approves them, found at build time (GYM-94.4).
// Each one turns a build flag on only when the package is installed, so code that needs it is loaded behind
// `process.env.<FLAG> === '1' ? require(...) : null` and Metro drops that require (and the package) otherwise.
// Set the flag to 0 in the environment to leave an installed package out of a build anyway.
const path = require('path');

const OPTIONAL = {
  EXPO_PUBLIC_IMAGE_PICKER: 'expo-image-picker',
  EXPO_PUBLIC_IMAGE_MANIPULATOR: 'expo-image-manipulator',
};

function installed(name) {
  try {
    // From the app folder (gymbro/), where package.json and node_modules are.
    require.resolve(`${name}/package.json`, { paths: [path.dirname(require.resolve('../package.json'))] });
    return true;
  } catch {
    return false;
  }
}

/** '1' when the package for this flag is installed and not switched off, else ''. */
function optionalFlag(flag) {
  if (process.env[flag] === '0') return '';
  return installed(OPTIONAL[flag]) ? '1' : '';
}

module.exports = { OPTIONAL, optionalFlag };
