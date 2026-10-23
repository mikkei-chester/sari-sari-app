---
status: doing
version: 1.5
---
# Phone reminders

[[Notifications]] step 2. Decision: [[Local reminders with expo-notifications]].
- Settings → **Reminders**: Low stock (8 AM), Close the day (pick 6 / 7 / 8 / 9 PM), Backup (when none sent for a week). Off by default; turning one on asks Android to allow notifications (a red line if blocked).
- `planReminders(db)` runs when Home loads (today's numbers) and when a switch changes.
- Tap a reminder → Low stock / Report / Backup.
- Expo Go may print a warning about notifications; the real check is the 1.5 build.

## Done when
- [x] Built
- [ ] Build: turn each on, allow; set Close the day to the next hour → it arrives; tap it → the Report
