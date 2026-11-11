---
status: done
version: 1.6
---
# Sarado muna (store closed for a while)

## What it does (one sentence)
When the store is closed for a while (an event, a trip, a fiesta), Sarry pauses her reminders, says so on Home, and helps tell the suki.

## Why the store needs it
Mikkei's idea ([[Feedback 2026-10-24]] insight 4): on a day off the app kept reminding (close the day, low stock) and nobody knew the store was closed.

## How it works
- Settings → **Sarado muna**: close for Today / Until tomorrow / 3 days / 1 week / Until I open. Saved as setting `closed_until` (the LAST closed day, or `open-ended`). `src/closed.ts`.
- While closed: `planReminders` plans nothing; Home shows a purple banner ("Sarado muna · Closed until Oct 27", Reminders are paused) with **💬 Tell my suki** (share menu, a polite Tagalog message with the date) and **Open the store**; Sarry sleeps ("Rest well!"); the evening Close-the-day card hides.
- After the last closed day it opens again by itself (checked whenever Home loads or Settings opens).
- Selling still works while "closed" (a helper can still sell; nothing is blocked).

## Done when
- [x] Close / open in Settings, banner + Tell my suki on Home, reminders paused (⚠ NOT TESTED)
- [x] Phone: close "Until tomorrow" → banner + Sarry sleeping; Tell my suki opens the share menu; Open the store → banner gone; the next day it's open by itself (tested 2026-11-12)
