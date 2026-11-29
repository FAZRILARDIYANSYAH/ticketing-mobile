const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Ensure sourceExts includes mjs and cjs for ESM modules like lucide-react-native
const { sourceExts } = config.resolver;
if (!sourceExts.includes('mjs')) {
  sourceExts.push('mjs');
}
if (!sourceExts.includes('cjs')) {
  sourceExts.push('cjs');
}

module.exports = config;
