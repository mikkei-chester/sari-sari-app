---
status: fixed
date: 2026-11-15
---
# New widgets missing from the widget picker in Sarry Dev

## Error message
None. In the Sarry Dev build Mikkei installed (the local build of 2026-11-14), the newer widgets don't show up in the phone's widget picker.

## Cause
**Not found yet.** What was checked on the PC (read-only, 2026-11-15):
- `app.json` declares all 8 widgets (Today, Today small, Quick scan, Low stock, Utang, Close the day, Expiring soon, Streak).
- The local `android/` manifest AND the built `app-debug.apk` (2026-11-14 23:20) register all 8 receivers as `com.mikkei.sarry.dev.widget.*`; the 8 Java classes, provider XMLs and description strings exist. Nothing Android would reject. So the APK is fine.
- The APK is versionCode 13, versionName 1.8.0 (`app.json` was never bumped to 1.9.0), the SAME versionCode as the earlier Sarry Dev.

Two suspects, not told apart yet:
1. The install didn't replace the old Sarry Dev (same versionCode 13), so the phone still runs an older build with fewer widgets.
2. The launcher shows a cached widget list.

`adb devices` found no phone on 2026-11-15 (not plugged in), so `adb shell dumpsys package com.mikkei.sarry.dev` could not be run.

## Fix (not done)
Next time: plug in the phone (USB debugging on) and run the read-only `dumpsys package com.mikkei.sarry.dev` to see the registered widgets and "lastUpdateTime". Then:
- Old build still there → raise `android.versionCode` to 14 in `app.json`, rebuild ([[Local Android build]]), install over Sarry Dev (store data stays).
- New build there → restart the phone / clear the launcher's cache.
- Both fine → read-only `adb logcat` for a widget error.
Without adb: Settings → Apps → Sarry Dev → "Last updated" (before 11-14 23:20 = old build).

## Lesson
Widgets are native: only the installed build's manifest counts, never JS reloads. Bump versionCode for every build you install over another, or Android may keep the old one. See [[Home screen widget]], [[Widget placed but blank]].

## 2026-12-21
`dumpsys appwidget` lists all 8 Sarry Dev widgets, so the receivers are there. What Mikkei sees in the picker is the Sarry icon instead of a picture: the preview pictures (`assets/widget-previews/`, `previewImage` in app.json) were added on 2026-12-13, after both installed builds (Sarry Dev 2026-11-14, store 1.9.0 2026-11-19). The 1.10 build brings them: check the picker then.
