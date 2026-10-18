# Build the Android app (APK)

Plan for [[Build a real Android app with EAS]]. **In progress (2026-10-18):** account made, project files ready. Next: Mikkei runs the build commands.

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
