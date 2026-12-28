---
date: 2026-11-17
---
# Signing key and updates

Why it matters: Android only installs an update **over** the old app when both have the **same package
name** and the **same signing key**. Otherwise the owner has to uninstall first, and because Sarry has
`allowBackup: false`, **uninstalling deletes the whole store**. From [[Sarry Going Public Plan 2026-11-17]] (section 3.2).

## The rules
- Package name stays **`com.mikkei.sarry`** forever (`app.json`).
- `versionCode` goes up on every build that gets shared (now 13).
- Every APK shared with stores is built with **EAS** (`preview` or `production` profile), so it's signed
  with the key EAS keeps. Not a local `assembleDebug` / `assembleRelease` build: those use
  `android/app/debug.keystore`, a different key ([[Local Android build]]).

## To do (by Mikkei, not done yet)
- [ ] Download a copy of the key: `eas credentials` → Android → production → "Download existing keystore".
      Keep it in **two** safe places off the project folder (e.g. a USB stick + a private cloud folder),
      with its passwords written down. Never in git: `*.jks`, `*.keystore`, `credentials.json` are in
      `.gitignore` (added 2026-11-17).
- [ ] Write down the key's SHA-256 fingerprint (shown by `eas credentials`).
- [ ] Google Play, first upload → App signing: choose **use my own existing key** (upload it with the
      PEPK tool Play Console offers), **not** "let Google create a key". Then compare the SHA-256 in
      Play Console (Setup → App signing) with the one written down. Source:
      [Use Play App Signing](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en).
- [ ] Before a store moves from the website APK to the Play version: install the Play build over the APK
      on a test phone **with data in it** and check the data is still there.
- [ ] 2027: Android developer verification goes global; register the package name and this key then
      ([Android Developers Blog](https://android-developers.googleblog.com/2026/03/android-developer-verification-rolling-out-to-all-developers.html)).
