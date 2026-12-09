// Metro config (GYM-238): the defaults from Expo, plus .glb so the bundled 3D models of the top 50 exercises load as assets.
// Later the models come from server storage (Ryan's plan) and this line can go.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('glb');

module.exports = config;
