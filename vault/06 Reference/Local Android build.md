---
date: 2026-10-28
---
# Local Android build (on my PC, free, no EAS)

Set up 2026-10-28 when the EAS free builds ran out (they reset on the 1st of each month). Everything is on **D:** (C: is small).

## What's installed
| What | Where |
|---|---|
| Java 17 (Eclipse Temurin), only for Android builds | `D:\Android\jdk17` (my Java 25 on D: stays for other things) |
| Android SDK (command-line tools, platform-tools / adb; Gradle downloads the rest) | `D:\Android\Sdk` |
| Gradle cache | `D:\Android\gradle` |
| Last build's log | `D:\Android\build-log.txt` |

User environment variables (Windows → "Edit environment variables for your account"): `JAVA_HOME=D:\Android\jdk17`, `ANDROID_HOME` and `ANDROID_SDK_ROOT=D:\Android\Sdk`, `GRADLE_USER_HOME=D:\Android\gradle`, and `D:\Android\Sdk\platform-tools` in Path. No Android Studio, no emulator (I test on my phone).

## Build Sarry Dev (development client)
In PowerShell, in the project folder (stop the Expo server first):
```
$env:APP_VARIANT = "development"
npx expo prebuild --platform android --no-install
cd android
.\gradlew.bat assembleDebug -PreactNativeArchitectures=arm64-v8a
```
- **Before building:** `.\gradlew.bat --stop` (old daemons hold about 4 GB) and close Chrome. Low memory made AAPT2 time out once: [[AAPT2 Link timed out]]. A build takes about 30 min on this laptop.
- Use these Gradle steps, not `npx expo run:android`.
- `APP_VARIANT=development` = the Sarry Dev name and package (`com.mikkei.sarry.dev`, see `app.config.js`), so it never replaces the real app.
- The APK: `android\app\build\outputs\apk\debug\app-debug.apk` → copy to the phone (USB, Drive, Messenger) and install, or `adb install -r` with USB debugging on.
- `arm64-v8a` only = quicker (my phones are arm64).
- prebuild changes `package.json` scripts (`android` → `expo run:android`): undo with `git checkout -- package.json`.
- The `android/` folder is in `.gitignore` (made again by prebuild). After adding a library with native code: prebuild again (`--clean` if something looks stale).

## Real app (release) builds
Still EAS (`eas build -p android --profile preview`): EAS keeps the real app's signing key. A local release build would need that key downloaded first (`eas credentials`).
