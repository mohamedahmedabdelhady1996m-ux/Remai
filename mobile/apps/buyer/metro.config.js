const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
// The customer's web app never opens a live channel or uploads a file, and browsers have URL built in: leave those out of it.
const none = path.join(__dirname, 'web-empty.js');
const skip = { '@supabase/realtime-js': none, '@supabase/storage-js': none, 'react-native-url-polyfill/auto': none };
const usual = config.resolver.resolveRequest;
config.resolver.resolveRequest = (ctx, name, platform) => {
  if (platform === 'web' && skip[name]) return { type: 'sourceFile', filePath: skip[name] };
  return (usual ?? ctx.resolveRequest)(ctx, name, platform);
};
module.exports = config;
