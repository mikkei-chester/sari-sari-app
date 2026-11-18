---
status: doing
---
# Website

One page that shows store owners what Sarry does and how to install it. Part 5 of [[Polish and launch plan]]. Decision: [[Website - plain HTML with Impeccable and Playwright]].

## What's on it (`website/index.html`)
Store-front hero ([[Website look - tindahan window hero]]: sign board, awning, window with the app, counter) + 4-feature strip → one day at the store (6 AM shopping list, 10 AM selling + Snap "coming soon" + GCash/Maya, 2 PM utang, 9 PM close the day) → green band "records stay on your phone" → easy for everyone (text size, dark, photos, languages) → Get Sarry (3 install steps) → Questions → footer. Plus `privacy.html` (needed for the Play Store: no data sent, camera only).

## How to look at it
Double-click `website/index.html`. Icons: `node website/scripts/make-icons.mjs` remakes them from the app's cartoon icons.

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
