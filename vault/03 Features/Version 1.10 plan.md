---
status: todo
version: 1.10
updated: 2026-11-17
---
# Version 1.10 plan (all rows kept, 2026-11-17)

Theme: **ready for a store that isn't ours.** 1.10.0 is the first build for other owners
([[Sarry Going Public Plan 2026-11-17]]), so it bundles "learn it alone" + "trust it with real money".
**1.9.0 ships first** (the [[Expiry dates]] test pass, then [[Price change history]]); nothing here starts before that.

## In the bundle (Claude's order, most important first)
| # | What | Why | Size |
|---|---|---|---|
| 0 | **Keyboard pass** (built 2026-11-17, not tested; on `feature/1.9`, so it ships in **1.9.0**) | Text boxes hidden behind the keyboard. See "Keyboard pass" below | done, phone-tested 2026-11-18 |
| 1 | **Practice store** (demo, direction B picked: [[Practice store]]) | A new owner tries selling without fear of messing up real data. See below | 2-3 sessions |
| 2 | **Kuha sa tindahan** (own-use take) | Family takes items: stock goes down, not a sale. Reuse `pull_outs` with a reason; shows in the Monthly report | 1-2 |
| 3 | **"Did you see it in GCash?"** | Non-cash sale asks Yes / Not yet; a "Not yet" list on Home. Never says GCash confirmed it | 2 |
| 4 | **Report a problem / Suggest a feature** in More | Opens Messenger / email with the version filled in; error log only if tapped | 1 |
| 5 | **Utang privacy** | One-time note on the first utang customer ("dito lang sa phone ko"), delete a fully paid customer | 1 |
| 6 | **Snap never auto-sells in public builds** | Wrong stock is risk #3 in the plan; top 3 + a tap | 1 |

## Left out on purpose
- **Tagalog / Bisaya**: ~1,800 lines + a native speaker check. Its own release (1.11?), not squeezed in.
- **Two-phone sharing**: needs its own design; export/import copy first, later.
- **New screens or looks**: the "NOT tested" list in [[Roadmap]] is long; 1.10 adds as little untested code as possible.

## Practice store (B picked, spec in [[Practice store]])
- Not a video or slideshow: owners skip those, and Sarry's rule is learn by doing ([[First run - do first, read less]]).
- Welcome step 2 gets a third choice: **"Try a practice store first"**. Sarry opens a **separate database file**
  (`sari-sari-practice.db`) with ~10 common products and 1 utang customer, a banner "Practice store, not saved"
  on every screen, and the existing [[Feature tour]] coach marks walk one sale, one utang, one restock.
- "Start my real store" closes it and deletes the file. Because it is a different file, practice sales
  can never mix into real sales, totals, widgets or backups (safer than marking rows as sample).
- Check before building: widgets and the backup must read the real file only; `SQLiteProvider databaseName` switch.
- 2 directions + Mikkei picks before any code ([[Design process]]).

## Keyboard pass (2026-11-17)
Every text box checked for "the keyboard covers it". Already fine: sheets (they lift), screens with `KeyboardSafe`,
search boxes at the top. Fixed:
- `Sheet` got `scroll`: tall forms scroll the box into view. On: GCash & load sheet, Bayad, Pay online, customer details,
  Add utang, Shopping list Add item, wallet balance.
- `KeyboardSafe` on Payment QR (test amount box) and the product picker (Confirm stayed behind the keyboard while searching).
- PIN popup and the lock screen: the recovery code box moves above the keyboard.

### Phone test
In [[Phone test 2026-11-17]] part 2.

## Done when
- [x] Mikkei picks the rows: all kept (2026-11-17)
- [ ] Each picked row has its own feature note and phone test
- [ ] Version bump to 1.10.0, APK, test pass
