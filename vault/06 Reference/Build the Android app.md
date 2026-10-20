# Build the Android app (APK)

Plan for [[Build a real Android app with EAS]]. **Done (2026-10-19):** first APK built and installed. Size problem: [[APK is 188 MB]].

## ⚠ Before anything: move the data with a backup
The real app has its **own** database, separate from Expo Go. Nothing moves by itself.
1. In **Expo Go**: Back up data → save the file to Google Drive.
2. After installing the real app: Restore backup → pick that file → Replace.
3. Check products, utang and photos are there. Keep the backup file.

## Decisions (done)
- **Package name:** `com.mikkei.sarry` — permanent, NEVER change it (a new one = a different app, data not carried over).
- **App name:** Sarry
- **Expo account:** made ✓

## Steps (Claude will do the file changes; Mikkei runs the account/build commands)
1. ✓ `app.json`: name, package, green icon/splash background, camera plugins (no microphone)
2. ✓ Icons drawn from the logo by `scripts/make-icons.py` (`python scripts/make-icons.py` to redraw)
   ✓ `eas.json` with the `preview` profile (APK)
3. Install the EAS command line: `npm install -g eas-cli`
4. `eas login` (Mikkei's account)
5. (eas.json is already made, skip `eas build:configure`)
6. `eas build -p android --profile preview` → builds in Expo's cloud (10–30 min on the free tier) → gives a download link.
7. On the phone: open the link → download the APK → allow "install unknown apps" for the browser → install.
8. Do the backup → restore from the top of this note.

## Good to know
- Code changes after that need a **new build** (or later: `eas update` for small changes).
- Keep developing with Expo Go as before; build a new APK when a version is ready for the store.
- The Expo SDK stays 57 ([[Pin Expo SDK 57]]).

## Updates (a new version over the installed app)
- Version **1.1.0** / versionCode **3** (2026-10-20). Every new build needs a HIGHER versionCode, or Android won't install it over the old one.
- Same package name + the same signing key (EAS keeps it) → it installs as an update and **the app's data stays**.
- Still: **back up first** in the installed app (More → Backup & restore → Back up now), just in case.
- Build: `eas build -p android --profile preview` (run it yourself: it uses your Expo login and takes 10–30 min). Download the APK from the link → install → open.
- After installing: check the APK size (Settings → Apps → Sarry) for [[APK is 188 MB]], and that the app opens. If it closes right away at start, R8 minify is the first suspect: set `enableMinifyInReleaseBuilds` to false in `app.json` and build again.
