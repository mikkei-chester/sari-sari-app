// Expo reads app.json first, then this file can change it before a build.
// `config` = everything from app.json.
//
// The development build ("Sarry Dev") gets its own name and package, so it
// installs NEXT TO the real Sarry app instead of replacing it (Android sees
// two different apps, each with its own data). eas.json sets APP_VARIANT
// for the development profile only; normal builds stay exactly as before.
module.exports = ({ config }) => {
  if (process.env.APP_VARIANT !== "development") {
    return config;
  }
  return {
    ...config,
    name: "Sarry Dev",
    // Its own link name: with the same "sarisariapp" as the real app, a
    // widget button (sarisariapp://sell) made Android ask which app to open
    scheme: "sarisariapp-dev",
    ios: {
      ...config.ios,
      bundleIdentifier: "com.mikkei.sarry.dev",
    },
    android: {
      ...config.android,
      package: "com.mikkei.sarry.dev",
    },
  };
};
