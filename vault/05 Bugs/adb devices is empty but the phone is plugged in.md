---
date: 2026-12-19
status: open
---
# adb devices is empty but the phone is plugged in

## Error message
`adb.exe: no devices/emulators found`, while Windows showed "Infinix HOT 60i" and "ADB Interface".

## Cause
The ADB server that had been running since the afternoon no longer saw the USB phone. Why is not known. `adb reconnect` didn't help.

## Fix
Workaround: a second ADB server on another port saw the phone at once: `adb -P 5038 devices`, then `-P 5038` in every command. Restarting the normal one (`adb kill-server`, then `adb devices`) should also work, not tried.

## Lesson
If Windows sees "ADB Interface", the cable and USB debugging are fine: look at the ADB server. Check the serial number before using a wireless device ADB offers: that one was not this phone.
