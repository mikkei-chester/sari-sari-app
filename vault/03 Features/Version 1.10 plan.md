---
status: doing
version: 1.10
updated: 2026-12-21
---
# Version 1.10 plan

> **Changed 2026-12-21 (Mikkei): 1.10.0 is a clean-up build.** It ships what was built since 1.9.0, the open bugs
> fixed or closed, and the privacy wording. The 6 features below move to **1.11** ([[Version 1.10 is a clean-up build]]).

## 1.10 clean-up checklist
- [x] Fix [[App closes on an address that doesn't exist]] (`+not-found.tsx`, tested on Sarry Dev 2026-12-21)
- [ ] Close the bug notes whose fix is built but not confirmed (2026-12-21: Widget placed but blank and New widgets missing closed; Play Protect now "Install anyway", check the message on 1.10; Couldn't save tested and closed; Keyboard on the receipt tested and closed (a 1 s lift after the keyboard closes is left); new: [[Widget looks tiny sometimes]]): [[Play Protect blocks APK with notification listener]], [[Widget placed but blank]], [[Couldn't save - NativeDatabase.prepareAsync NullPointerException]], [[New widgets missing from the widget picker in Sarry Dev]], [[Keyboard covered the Other amount on the receipt]], [[Snap sells things it shouldn't without Not an item photos]]
- [ ] Mark the dev-only warnings as harmless: [[Can't perform a React state update on a component that hasn't mounted yet]], [[The screen (tabs) was removed natively]], [[Couldn't keep the draft - database is locked]], [[Cannot find native module ExpoScreenCapture]]
- [ ] Mikkei's Sarry Dev checks (2026-12-21: Claude can't do these: PIN, or real items in front of the camera):
  - [x] Counter Mode (Claude, adb, 2026-12-21, test PIN set in Sarry Dev at Mikkei's OK): no PIN → "Set a PIN first"; wrong PIN → "Wrong PIN"; Pick stops at the stock left; +1 again at 0 left asks "It's here: sell it / Skip"; Sukli ₱20 → ₱10; receipt R-000016 saved; Back sends the app away but it reopens IN Counter Mode; Exit asks the PIN again (no 5-minute grace) and lands on Home with the sale counted
  - [ ] B2: Scan to sell, add an item, Done (receipt open), hold a product's barcode in front of the camera ~3 s: nothing is added; Done, then the same barcode adds it ([[Camera kept scanning behind the receipt]])
  - [ ] Train Snap with real items + Snap sells only with 2+ Not an item photos ([[Snap sells things it shouldn't without Not an item photos]])
  - [ ] The outline around the item: keep or remove
  - [ ] ~10 real items: say what feels slow
- [x] Privacy wording: app line changed, website privacy page + FAQ committed on `website`, **push with the 1.10 APK** ([[Privacy policy and Data safety]]); Data safety form + store credit wait for a Play listing
- [ ] Commit leftover notes; decide on the untracked `eslint.config.js`
- [ ] Version 1.10.0 / versionCode 15, store build, install over the store app, test pass (2026-12-21: bumped `98662f0`, EAS preview APK built with the store key: https://expo.dev/accounts/mikkei/projects/sari-sari-app/builds/eececd0b-fbbd-467c-bebd-46505f2c9841, 81 MB, copied to Downloads. NOT installed yet, real-item checks not done)

# 1.11 features (planned 2026-11-17 as 1.10, all rows kept)

> **2026-12-28:** rows 2-6 are built, see [[Version 1.11]]. Row 1 (Practice store) moved to 1.12 (Mikkei).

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
