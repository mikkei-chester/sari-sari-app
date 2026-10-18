# Build the Android app (APK)

Plan for [[Build a real Android app with EAS]]. **Not done yet.** Do it together with Claude, step by step.

## ⚠ Before anything: move the data with a backup
The real app has its **own** database, separate from Expo Go. Nothing moves by itself.
1. In **Expo Go**: Back up data → save the file to Google Drive.
2. After installing the real app: Restore backup → pick that file → Replace.
3. Check products, utang and photos are there. Keep the backup file.

## Decisions Mikkei makes first
- **Android package name**: a permanent ID, e.g. `com.mikkei.sarisari`. It can NEVER change after the first install (a new one = a different app).
- **App name** on the phone, e.g. "Sari-Sari Inventory" (can change later).
- An **Expo account** (free): https://expo.dev/signup

## Steps (Claude will do the file changes; Mikkei runs the account/build commands)
1. `app.json`: set `"name"`, and under `"android"` add `"package": "com.mikkei.sarisari"` (the chosen one).
2. Check camera/photo permission messages for the camera (`expo-camera`, `expo-image-picker` plugins).
3. Install the EAS command line: `npm install -g eas-cli`
4. `eas login` (Mikkei's account)
5. `eas build:configure` → creates `eas.json`. Add a profile that makes an **APK** (installable file) instead of an AAB (Play Store file):
   ```json
   "preview": { "android": { "buildType": "apk" } }
   ```
6. `eas build -p android --profile preview` → builds in Expo's cloud (10–30 min on the free tier) → gives a download link.
7. On the phone: open the link → download the APK → allow "install unknown apps" for the browser → install.
8. Do the backup → restore from the top of this note.

## Good to know
- Code changes after that need a **new build** (or later: `eas update` for small changes).
- Keep developing with Expo Go as before; build a new APK when a version is ready for the store.
- The Expo SDK stays 57 ([[Pin Expo SDK 57]]).
