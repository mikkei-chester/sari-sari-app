---
updated: 2026-11-18
---
# Conversations

> One conversation = one end goal. Start it with `/next <name>`, finish it with `/wrap`, then open a
> **new** conversation for the next row. Each row says which notes to read, so a session doesn't
> load everything.

| # | Conversation | End goal (done when) | Reads only |
|---|---|---|---|
| 1 | **Test pass 1.7.0** (Sat 10-31) | [ ] Every box in the "Saturday test pass" checklist ticked or turned into a fix; fixes built; code frozen | [[Release 1.7.0]], open bugs |
| 1b | **App UX Audit and Features** (Sat 10-31, for 1.7.0) | [ ] [[UX audit 2026-10-31]] done ✓; fixes picked ✓ and built ✓; tested on the phone (the Audit fixes box in [[Release 1.7.0]]) | [[UX audit 2026-10-31]], [[Release 1.7.0]] |
| 2 | **Ship 1.7.0** (was Sun 11-01, needs a new date) | [ ] EAS APK installed on both phones, quick check OK, speed + APK size written down, tag `v1.7.0`, `feature/1.8` merged into `main`, pushed | [[Release 1.7.0]] (Sunday checklist) |
| 3 | **Speed (1.8)** | [ ] Real APK numbers reviewed; Home header split only if Home is slow; measured again | [[Version 1.8 plan]] part 2 |
| 4 | **Snap step 3: auto-calibrate** | [ ] Snap photos for 3–4 more loose items, auto-calibrate built + tested, accuracy test at least 25/30 | [[Snap that calibrates itself]], [[Snap speed and accuracy]] |
| 5 | **Visual review** | [ ] Product screen + receipt reviewed and fixed ✓ ([[UX audit 2026-10-31]] round 4, not tested); left: More on the phone, dark mode, Extra large, Settings, lock screen; [[UX audit 2026-10-29]] #1b + #4 / #6 leftovers in `sell.tsx` / Counter Mode | [[Polish and launch plan]] part 3, [[UX audit 2026-10-29]], sarry-design skill |
| 6 | **Website launch** (after the limited test: [[APK download for limited testers]]) | [ ] Download link + contact (Facebook page + email, waiting for both), every sentence true for 1.8.0 ✓ (2026-11-14, Mikkei to read), hosted ✓ (+ decision note), own domain (paused), Facebook cover + profile ✓ | [[Website]], [[Polish and launch plan]] part 5 |
| 7 | **Monthly report** | [ ] Step 1 of the agreed spec built and tested | [[Monthly report]] |
| 8 | **Tagalog / Bisaya** | [ ] `tl.ts` / `ceb.ts` filled, the language switch works | [[Phase 5 - Translations and Accessibility]] |
| 9b | **Widgets phone test** | [ ] New Sarry Dev build; every step of "Widgets phone test" in [[Home screen widget]] passes or becomes a fix; screenshots critiqued; committed | [[Home screen widget]], [[Widget clean pass]], preview https://claude.ai/artifact/9LCVsugT3EyVvsi2hFdLmP |
| 9 | **Expiry dates test (1.9.0)** | [x] Every [[Expiry dates]] "Done when" box (steps 1-8) ticked (2026-11-17, no issues); [x] then [[Price change history]] spec agreed (2026-11-18, direction B) | [[Expiry dates]], [[Expiry date - a line and a wheel sheet]] |
| ▶ 10 | **Price change history step 1** | [ ] Step 1 of [[Price change history]] built and tested on the phone (then steps 2-3 in the next conversations) | [[Price change history]], [[Price change history - a table, not worked out from sales]], `src/db.ts` rows in [[Code Map]] |
| 11 | **Widget fixes from screenshots** (2026-11-18) | [ ] Each point fixed or answered, new Sarry Dev build, checked on the home screen: (1) big widget says "Updated 12:13 PM" at 4:12 PM (stale time, nothing redrew it); (2) its day letters W T F S S M T sit right on top of the Scan to sell / Utang buttons, the bars above are empty dashes; (3) calendar widget: "Novembe" cut off, 29 and 30 not under the S and M columns; (4) one-line widgets (Close the day, Nobody owes you, Nothing expiring) are tall boxes with lots of empty space; (5) Utang button outline (purple) doesn't match Scan to sell | [[Home screen widget]], [[Widget clean pass]], [[New widgets missing from the widget picker in Sarry Dev]] |
| 12 | **Lock screen look** | [ ] 2 directions as an artifact (sarry-design: 2 directions, wait for the pick); Mikkei picks; built and tested. Seen 2026-11-18: two Sarrys stacked (waving Sarry above the logo's Sarry face), lots of empty space under the keypad, blue "Forgot the PIN?" link | [[Lock and PIN - everyday action up front]], sarry-design skill |
| 13 | **Scan tour feels off** | [ ] Ask Mikkei what feels off (steps, words, where the bubble points, timing), then fix and test on the phone | [[First run - do first, read less]] |

## Parked (not a conversation yet)
- Snap: mark doubtful own photos on the Snap photos card (`doubtfulOwnPhotos` is ready, 2026-11-11)
**Mikkei's "something big" on 2026-11-02 (not known yet: ask first).** Bundle prices (3 for ₱25), price history, profit per product, expiry dates, "Help & words" screen
(waiting for an OK), APK size trim ([[Phase 6 - APK Size Trim]]), two phones sharing data, new skills
to check; **after the test pass:** Price later step 2 (Set prices chain for products), new puhunan when restocking from Low stock, the balance going below zero when a partly paid utang sale is cancelled; **after 1.7.0 ships:** habit streaks, monthly family card, Sarry outfits, one shared code path for Scan to sell and Counter Mode, Home loading less; a real basket on Home (needs 2 directions), deleting a customer; website: test on a real cheap Android phone, keep or remove the shelf's hanging sachets, seals at 34% if 40% hides the products too much, show the shelf to real store owners. **2026-11-06 (wallets):** a one-time "Set up balances" sheet for a brand-new store (option B), is the All tools sheet's Close still slow on the phone, Maya's wallet drawing vs the Expenses icon (too alike?), Impeccable `init` (PRODUCT.md) if more design work comes, more SIM providers (TNT, TM, GOMO) only if asked. **2026-11-12 (expiry):** an expiry date on Home's Restock and the ••• sheet's Restock (it looks like the product screen's but has no date; option B in [[Restock on a product's screen - that product only]]); the gear button half-covering the line under "Mikkei's Store" on Home (check on the phone); decide what to commit from `assets/sarry-animations/` (mp4 / zip are big); if Metro's error 500 comes back, block `assets/sarry-animations` in metro.config. **2026-11-13 (widgets):** Utang widget as circles sized by what each owes (Screen time reference), a daily goal ring, selling from the home screen (risky: the widget writing while the app saves), widget picker preview pictures from real screenshots. **2026-11-14 (website):** the website doesn't show GCash & load, Expenses, widgets, Monthly report or Expiry dates yet (add once each is tested and shipped); Taglish Facebook bio (option B) if Mikkei likes it; `hello@` email on the own domain via Cloudflare Email Routing. **2026-11-17 (release size):** remove `expo-camera` and use VisionCamera everywhere (one barcode reader, smaller app; breaks Expo Go scanning); decide whether to commit the leftover `sarry-animations` webp / `256/` / SVGator files (left untracked). **2026-11-17 (Instagram refs):** a shared-element move (Home photo grows into the product screen) only if it stays quick and Reanimated supports it well; Mobbin for looking at other apps' sell / utang screens. **A new idea that comes up in the middle of a conversation goes here; it isn't built then.**

## Rules
- One row per conversation. Don't mix app work and website work.
- `/next <row name>` reads [[Roadmap]] (short checkpoint) + only that row's notes.
- `/wrap` ticks the row's "done when", moves ▶ to the next row, and says which conversation is next.
- A conversation that gets long before reaching its goal: `/wrap` anyway. The next one picks up from the same row.
