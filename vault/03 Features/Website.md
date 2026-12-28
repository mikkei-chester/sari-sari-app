---
status: doing
---
# Website

One page that shows store owners what Sarry does and how to install it. Part 5 of [[Polish and launch plan]]. Decision: [[Website - plain HTML with Impeccable and Playwright]].

## What's on it (`website/index.html`)
The listahan beside the app ([[Website look - the notebook beside the app]]) → four owner questions, each a colored panel with a notebook slip and the app → one day at the store (6 AM, 10 AM, 2 PM, 5 PM, 9 PM) → "Made behind a real counter" → Try Sarry (join the test + 3 install steps) → Questions → closing band → footer. Plus `privacy.html` and `404.html`. Design rules: `website/DESIGN.md` on the `website` branch. The older boxes below describe parts that are gone (shelf, jars, demo).

## How to look at it
Double-click `index.html` in `D:\Projects\sari-sari-website\website` (the `website` branch; the copy in the app folder is old). Icons: `node website/scripts/make-icons.mjs` remakes them from the app's cartoon icons.

## Done when
- [x] Audience decided: store owners (+ anyone curious)
- [x] Page built, light + dark, phone + desktop (checked with Playwright, no sideways scroll at 390 px)
- [x] Privacy page
- [x] Real screenshots in the 5 phone frames (2026-10-29): `website/screens/*.webp` (home, shopping-list, scan-to-sell, utang, sales-report; 540 px WebP, about 40 KB each), cleaned: sample photos from Wikimedia Commons (credits in `website/screens/CREDITS.md`), made-up amounts and names (Rosa's Store, Aling Rosa, ₱845 / ₱868 / ₱23 / ₱239), floating gear removed, cartoon icons on the shopping list. Raw ones in `website/screens-raw/` (git-ignored, never commit). Made with a scratch script, not kept in the repo
- [x] Interactive parts (2026-10-29): [[Website interactive parts]] (try-it demo, Sarry poses, sky, tappable listahan) + Low Stock screenshot
- [x] Round 2 from Mikkei's references (2026-10-30): [[Website references round 2]] (floating cards, bento grid, drawn sky, tilted phones, closing band, footer)
- [x] Stitch round (2026-10-30): [[Website ideas from Stitch]] (day cards, real reminder text, promise / step / FAQ cards)
- [ ] Download link (APK on GitHub Releases or elsewhere) + contact (Facebook / Messenger / email). 2026-11-14: Facebook page added (new question "How do I ask a question or report a problem?", footer link, privacy page): https://www.facebook.com/profile.php?id=61596296861885; email still to come; download spot says "being tested by a few stores first"
- [ ] Own domain (recommended `sarryapp.com` via Cloudflare, 2026-11-14) or a renamed workers.dev address: the current one shows part of the email
- [x] Facebook page cover + profile picture (2026-11-14): [[Facebook page look - same as the website]]
- [ ] Mikkei reads every sentence and fixes anything not true for the shipped version. 2026-11-14: Claude checked every claim against 1.8.0 and fixed 4 (low stock, Snap, Counter Mode, download) + the privacy page; Mikkei OK'd it and it went live 2026-11-18
- [x] Hosted (2026-11-10): Cloudflare Workers, `https://sari-sari-app.mikeechester06.workers.dev`, from the `website` branch. [[Host the website on Cloudflare Workers]]. Redeploy by hand: `npx --yes wrangler@4.164.0 deploy` in `D:\Projects\sari-sari-website\website` (the `website` worktree)
- [x] GCash, load and expenses on the page (2026-11-18): a 5 PM moment "Load and GCash" (sheet, wallet + load SIM balances, expenses, sample cash-in slip), clock 6 / 10 / 2 / 5 / 9. Pushed and deployed 2026-11-18 (with the 11-14 sentence check + Facebook contact, Mikkei OK'd). Widgets, Monthly report, Expiry dates wait until 1.9 ships
- [ ] Visit counts: Cloudflare Web Analytics (no cookies). Needs the site token from the Cloudflare dashboard (Web Analytics → Add a site → the workers.dev address); then the script on every page + a "This website" part on the privacy page
- [ ] Tagalog version (later)
- [x] Notebook redesign (2026-12-20): built, pushed and live (`090af8a`, `1ebc341`); the day story's amounts match the app pictures (`47b7b92`)

## The phones work (2026-12-20)
Mikkei: the page was bland and the utang wasn't tappable. Colors: [[Website accent - mango]].
- [x] Green and mango bands, cream between, four colored question panels
- [x] Every phone is the app with made-up data; a bayad or a sale shows in every phone and notebook (`phone.js`, `phone.css`)
- [x] New lower half: switches that change the phone, drawn install steps, questions in 3 cards, your store's name on the phone
- [x] The day story's phones show on small screens too
- [x] Mikkei looked at it; live (2026-12-20, `dea43e8`)
- [x] Dark green first screen and a widgets part built ([[Website first screen - dark green]])
- [x] First screen and widgets live (2026-12-20, `155a238`)
- [ ] Mikkei tries it on a real phone

## Things to tap (2026-12-20)
The idea: you tap, the notebook writes it. Short motion, no loops, made-up data, fine without JavaScript.
- [x] 1. "How much is it all?": tap a photo, the slip writes the line, the total changes, the stock goes down
- [x] 2. First screen: tap a name, it gets crossed out; the app's total, count and list follow (paid ones go last, like in the app)
- [x] 3. "What do I need to buy?": − and + change the total to spend; a tick crosses the item out in the app and the notebook
- [x] 4. "How much did I earn today?": tap the ???, the pen writes the puhunan, then the tubo (2,140 − 1,594 − 60 = 486)
- [x] 5. Clear pressed, hover and keyboard looks on every button, link and question
- [x] Pushed and live (2026-12-20, `ca71afe`)
- [ ] Mikkei tries all of it on a real phone

Checked in Chrome at 320, 390, 1000 and 1440 px, with reduced motion and without JavaScript. Not on a real phone.
