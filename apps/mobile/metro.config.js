// Expo SDK 52+ configures Metro for monorepos automatically
// (watchFolders, nodeModulesPaths, symlinks, package exports).
// Keep overrides out unless something actually breaks.
const { getDefaultConfig } = require('expo/metro-config');

module.exports = getDefaultConfig(__dirname);
