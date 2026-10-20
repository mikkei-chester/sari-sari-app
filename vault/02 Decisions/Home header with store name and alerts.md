---
date: 2026-10-20
status: decided
---
# Home header with store name and alerts

## Question
Mikkei: "should there be something in the header, or as is?"

## Options
1. As is: only the logo (empty space on the right).
2. **Like Stitch**: logo + the store's name on the left, a 🔔 bell with a count on the right.

## Decision
Option 2 (Claude's recommendation; Mikkei: "go ahead").

## How
- Home hides the tab header and draws its own app bar (safe-area top padding): `Logo` + `settings.store_name`, bell → `/alerts` with a red count = `getAlerts(db).length`.
- Store name: Settings → Store → Store name (saved on leaving the box); also on More's store card.
- The bell is step 1 of [[Notifications]] (no library). Phone notifications come later.

Also fixed: Reanimated "shared value's .value inside inline style" warning (the Report's payment parts had a field named `value` used in an inline style → renamed `amount`); the margin pill now uses only sales with a puhunan and hides otherwise.

## Later the same day (Mikkei)
- The pulsing "live" dot on the money card is removed (a still dot); `PulseDot` deleted.
- Alerts: no colored left stripe; all alerts are compact rows inside ONE box with thin lines between them.
