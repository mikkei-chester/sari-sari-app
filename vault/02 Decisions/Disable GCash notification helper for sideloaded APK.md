# Disable GCash notification helper for sideloaded APK

## Question
Play Protect blocks the APK. Keep the notification listener, or ship without it?

## Options
1. Turn off Play Protect scanning on each phone (testers too).
2. Ship without the notification listener.
3. Play Store release (strict permission review).

## Decision
Option 2 for now. The service is commented out and a flag hides the UI. Code stays, so it can come back.

## Why
Testers and website downloaders can't be asked to turn off Play Protect. To bring it back: set `WALLET_WATCH_ENABLED = true` in `src/walletWatch.ts` and uncomment the `<service>` in the module manifest. Related: [[Play Protect blocks APK with notification listener]].
