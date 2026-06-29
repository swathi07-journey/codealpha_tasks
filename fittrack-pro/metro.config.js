const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Add webassembly extension to assetExts so expo-sqlite can load wa-sqlite.wasm on Web
config.resolver.assetExts.push('wasm');

module.exports = config;
