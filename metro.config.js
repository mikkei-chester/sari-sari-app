// Metro = the tool that bundles the app's code and files for the phone.
// We start from Expo's normal settings and only add one thing:
// `.tflite` files (the Snap to identify model in assets/models/) count as
// assets, like pictures, so `require("...tflite")` works.
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push("tflite");

module.exports = config;
