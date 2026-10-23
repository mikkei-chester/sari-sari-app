---
date: 2026-10-24
---
# Local reminders with expo-notifications

## Question
Mikkei wants phone notifications for the OWNER (low stock, close the day, backup) — not SMS to customers (customers stay "you tap Send").

## Options
- `expo-notifications`, LOCAL scheduled notifications (official Expo; no server, no internet).
- Push notifications (needs a server + Expo push / FCM): not needed, everything is on the phone.
- A background task to compute fresh numbers at notification time: more moving parts.

## Decision
`expo-notifications` (Mikkei OK, server stopped), local daily reminders. Because a scheduled notification's words are fixed, `planReminders(db)` (`src/notify.ts`) cancels and re-plans them every time Home loads, with today's numbers: low stock 8 AM (only while something is low), close the day at 6/7/8/9 PM, backup 10 AM (only when none was SENT for 7 days). Off by default; Settings → Reminders turns each on and asks Android's permission then. Tapping one opens its screen (`NotificationTaps`, `data.route`).

## Why
No server, works offline, small. Fresh enough: numbers are as of the last time Sarry was opened (usually the same day).
