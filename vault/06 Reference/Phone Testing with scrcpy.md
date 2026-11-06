# Phone Testing with scrcpy

scrcpy shows the real Android phone in a window on the laptop. You can tap with the mouse, type with the keyboard, take screenshots and record videos. It does not install anything on the phone and does not touch Sarry's data.

## What's already on this laptop (checked 2026-11-02)
- `adb` is installed at `D:\Android\Sdk\platform-tools\adb.exe` (from the Android SDK, see [[Local Android build]]), but it is **not on PATH**, so plain `adb` won't work in a new terminal yet.
- scrcpy **5.0.1 installed** at `D:\Tools\scrcpy` (portable zip, 25 MB, on the user PATH). It has its own `adb.exe`, so `adb` works in a new terminal through that folder.
- C: has ~24 GB free, D: has ~358 GB.

## 1. Install scrcpy (portable, on D:)
Recommended: the **portable zip on D:**, not winget.
- winget puts it under `C:\Users\...\AppData\Local\Microsoft\WinGet\Packages` (on C:, which is nearly full).
- The zip is small (~7 MB download, ~20 MB unzipped), needs no installer, and comes with its own `adb.exe`.

Steps:
1. Go to https://github.com/Genymobile/scrcpy/releases and download the latest `scrcpy-win64-vX.Y.zip`.
2. Unzip it to `D:\Tools\scrcpy` (so `D:\Tools\scrcpy\scrcpy.exe` exists).
3. Add `D:\Tools\scrcpy` to PATH: Start → "Edit environment variables for your account" → `Path` → Edit → New → `D:\Tools\scrcpy` → OK. Open a **new** terminal.
4. Check: `scrcpy --version`.

> Two adb versions can fight ("adb server version doesn't match"). If that happens, run `adb kill-server` and use only one. Simplest: put only `D:\Tools\scrcpy` on PATH and use its adb.

## 2. Turn on USB debugging on the phone (once)
1. Settings → About phone → tap **Build number** 7 times (on some phones it's under Software information). Enter your PIN. "You are now a developer."
2. Settings → System → **Developer options** (search "Developer" if you can't find it).
3. Turn on **USB debugging**.
4. Xiaomi/Redmi/POCO only: also turn on **USB debugging (Security settings)**, or mouse clicks won't work.

## 3. Connect and check
1. Plug the phone into the laptop with a USB cable that carries data (some cheap cables only charge).
2. On the phone, pick "File transfer" if it asks what the USB is for.
3. Run:
   ```
   adb devices
   ```
   - `XXXXXXXX  device` → good, connected.
   - `unauthorized` → look at the phone: there's an "Allow USB debugging?" popup. Tick "Always allow from this computer" → Allow. Missed it? Unplug, plug back in. Still stuck? Developer options → **Revoke USB debugging authorizations**, then unplug and plug back in.
   - Nothing listed → try another cable or USB port, check USB debugging is on, try "File transfer" mode, then `adb kill-server` and `adb devices` again.

## 4. Useful scrcpy commands
| What | Command |
|---|---|
| Normal window | `scrcpy` |
| Slow laptop (smaller, lighter) | `scrcpy --max-size 1024 --video-bit-rate 2M --max-fps 30` |
| Keep the phone awake while plugged in | `scrcpy --stay-awake` |
| Phone screen off, laptop window on (saves battery) | `scrcpy --turn-screen-off --stay-awake` |
| Record a Sarry demo video | `scrcpy --record "D:\Videos\sarry-demo.mp4"` |
| Record without showing a window | `scrcpy --no-window --record "D:\Videos\sarry-demo.mp4"` |

Make the folder first (`mkdir D:\Videos`). Stop recording with Ctrl+C in the terminal or by closing the window; the .mp4 is saved then.

### Over Wi-Fi (no cable)
Phone and laptop on the same Wi-Fi.
- Easiest (scrcpy 2.0+): plug in by USB once, then `scrcpy --tcpip`, then unplug. It finds the phone's IP by itself.
- Or by hand: with USB plugged in, `adb tcpip 5555`, unplug, then `adb connect <phone-ip>:5555` (phone IP: Settings → About phone → Status / Wi-Fi details), then `scrcpy`.
- Wi-Fi is slower than USB. Use the "slow laptop" options above if it lags.
- After the phone restarts, Wi-Fi debugging turns off; plug in by USB again.

### Handy keys in the scrcpy window
- Right click = Back. Middle click = Home.
- Alt+O turns the phone screen off (window stays on).
- Ctrl+V pastes laptop text into the phone.
- Drag a file onto the window → it's copied to the phone's Download folder.

## 5. Show Claude a bug
**Screenshot:** scrcpy has no screenshot shortcut, so either:
- Windows: Win+Shift+S and drag around the scrcpy window. Save it to e.g. `D:\Projects\sari-sari-app\refe\` (or paste the path in the chat).
- Or the phone's own screenshot (power + volume down) and copy it over.

**Crash or red error screen — get the log:**
1. Before reproducing, clear the old log on the laptop side only: `adb logcat -c` (this clears the log buffer, not app data).
2. Reproduce the crash on the phone.
3. Save the log to a file:
   ```
   adb logcat -d *:E ReactNativeJS:V > D:\Videos\crash.txt
   ```
   (`-d` = dump what's there and stop; `*:E` = errors only; `ReactNativeJS:V` = everything the app's JavaScript printed, including `console.log`.)
4. Tell Claude the file path, or paste the last ~50 lines.

Also useful: the red error screen in Expo Go and the `npx expo start` terminal often show the JS error already. logcat matters most when the app closes with no message (a native crash).

## 6. Things that can WIPE Sarry's data — don't
Sarry's store data (products, sales, utang) lives inside the app on the phone. In Expo Go, it lives inside **Expo Go**.
- **Uninstalling** Expo Go or the Sarry APK (from the phone or `adb uninstall`) → data gone.
- **Clear data / Clear storage** in Android app settings, or `adb shell pm clear ...` → data gone.
- Installing an APK signed with a different key can force an uninstall first → data gone. `adb install -r` on the same signed app keeps data, but back up first anyway.
- Factory reset, or "Revoke" anything in Settings → Apps that offers "clear".
- **Safe:** scrcpy itself, `adb devices`, `adb logcat`, screenshots, recording, turning USB debugging on/off, revoking USB debugging authorizations.

Before anything risky: make a backup in Sarry first ([[Automatic backup]]).

Related: [[Commands]], [[Local Android build]], [[Build the Android app]].
