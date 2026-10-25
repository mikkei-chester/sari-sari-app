---
status: doing
version: v10
---
# Notifications

## What it does (one sentence)
The app reminds the store about things that need attention: low stock, overdue utang, an old backup, closing the day.

## Why the store needs it
Mikkei (2026-10-20): "add something like a notification feature". Busy days → things get forgotten.

## Two kinds (build in this order)
1. **In-app alerts (no new library)**: a 🔔 bell on Home with a count, opening an "Alerts" list worked out from the data the app already has:
   - products running low / sold out (→ Shopping list)
   - utang overdue 30+ days (→ the customer, 💬 reminder)
   - no backup for 7+ days (→ Backup)
   - day not closed yet after e.g. 8 PM (→ Close the day)
   - shopping list items bought but not added to stock
2. **Phone notifications (expo-notifications)**: scheduled LOCAL notifications (no server): e.g. "Close the day" every evening, "Back up" weekly, "3 items running low" in the morning. Settings: on/off per kind + times.
   - Needs `npx expo install expo-notifications` (server stopped) and a permission prompt (Android 13+).
   - ⚠ Check first: local notifications in Expo Go on Android (push notifications are NOT in Expo Go since SDK 53; local ones should be) — otherwise test in a development build / the APK.

## Done when
- [x] In-app alerts screen (`/alerts`, `src/alerts.ts` → `getAlerts`: sold out, running low, utang overdue 30+, bought not stocked, no backup 7+ days, day not closed after 6 PM) + 🔔 with a red count in the new Home header. ⚠ NOT TESTED
- [x] Each alert opens the right screen. ⚠ NOT TESTED
- [x] Phone notifications: close the day (evening), backup (weekly), low stock (morning), each on/off in Settings → built in 1.5 ([[Phone reminders]]). ⚠ NOT TESTED; only works in the installed app, not Expo Go ([[Cannot find native module ExpoTopicSubscriptionModule]])
- [x] Tested on the phone (Mikkei, 2026-10-25: notifications come through)

## Notes / links
- [[Future features]] · [[Shopping List]] · [[Phase 3 - Utang Redesign]]
