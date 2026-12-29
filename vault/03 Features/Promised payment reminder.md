---
status: todo
version: 1.12
---
# Promised payment reminder

A user asked for reminders before an utang is due. Mikkei said yes on 2026-12-29: add it **after 1.11**.

Today ([[Promise to pay]]): the date shows on the Utang list and in the 🔔 alerts on the day and
after. The phone itself says nothing, and there is no heads-up before the day.

## What to build
- A phone notification to the **store owner** the day before and on the day of a promised payment.
- Only for customers who still owe. The owner sends the message; Sarry sends nothing to customers.

## How it fits
- `planReminders` in `src/notify.ts` already cancels and re-plans every reminder, so add these there
  (one-time date triggers).
- A switch in Settings → Reminders, off by default like the others ([[Phone reminders]]).
- Quiet during [[Sarado muna]]. Works in the installed app only, not Expo Go.

## Ask Mikkei before building
- What time of day?
- Names and amounts can be read on a locked screen: show them, or only "2 promised to pay"?
- Should the SMS text also say the promised date?

## Done when
- [ ] Notification the day before and on the day, tapping it opens the Utang tab
- [ ] None after the utang is paid or the promise removed
- [ ] Phone test in the installed app
