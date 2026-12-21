---
status: open
---
# Play Protect blocks APK with notification listener

## Error message
"App blocked to protect your device. This app can request access to sensitive data. This can increase the risk of identity theft or financial fraud." (Google Play Protect, after downloading the Sarry APK.)

## Cause
Most likely the GCash helper: `WalletNotificationService` declares `BIND_NOTIFICATION_LISTENER_SERVICE`, which Play Protect treats as sensitive for sideloaded apps. Not yet confirmed by a build without it.

## Fix
Service commented out in the module manifest and `WALLET_WATCH_ENABLED = false`. Status stays `open` until a new build installs cleanly. See [[Disable GCash notification helper for sideloaded APK]].

## Lesson
Sensitive permissions (notification listener, SMS, accessibility) can stop a sideloaded APK from installing at all, so check this before giving the APK to testers.

## 2026-12-21
Mikkei: 1.9.0 (helper off) installed with **Install anyway**, so it is no longer a hard block. Still open: testers will see a warning. With the 1.10 build, note which message shows (the "sensitive data" one = the listener is still seen; a plain "unknown app" one = normal for any APK outside the Play Store).
