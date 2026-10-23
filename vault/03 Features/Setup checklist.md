---
status: done
version: 1.4
---
# Setup checklist

"Finish setting up Sarry" (reference: a "Get set up for success" checklist, [[Design References]] 2026-10-23).
- Home, under the money card: a card with Sarry's head, a progress bar and "3 of 7" → a sheet with the 7 steps. Each step **ticks by itself** from real data (`getSetupSteps` in `src/setupChecklist.ts`) and opens its screen:
  store name (/settings) · 5 products (/add) · photos for 3 products (/catalogue) · owner PIN (/security) · GCash/Maya QR (/payment-qr) · first backup sent (/backup, `last_backup_at`) · daily goal (/settings).
- The card goes away when all 7 are done, or with **Hide this** (setting `setup_card_hidden`).

## Done when
- [x] Built, released in 1.4.0
- [ ] Phone: card shows the right count; tap a step → right screen; do it → back on Home it's ticked; Hide this
