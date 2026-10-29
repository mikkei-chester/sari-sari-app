---
status: doing
---
# Website

One page that shows store owners what Sarry does and how to install it. Part 5 of [[Polish and launch plan]]. Decision: [[Website - plain HTML with Impeccable and Playwright]].

## What's on it (`website/index.html`)
Hero (logo, "Your sari-sari store, counted for you.", Get Sarry button) → one day at the store (6 AM shopping list, 10 AM selling + Snap "coming soon" + GCash/Maya, 2 PM utang, 9 PM close the day) → green band "records stay on your phone" → easy for everyone (text size, dark, photos, languages) → Get Sarry (3 install steps) → Questions → footer. Plus `privacy.html` (needed for the Play Store: no data sent, camera only).

## How to look at it
Double-click `website/index.html`. Icons: `node website/scripts/make-icons.mjs` remakes them from the app's cartoon icons.

## Done when
- [x] Audience decided: store owners (+ anyone curious)
- [x] Page built, light + dark, phone + desktop (checked with Playwright, no sideways scroll at 390 px)
- [x] Privacy page
- [ ] Real screenshots in the 5 phone frames (after the look polish): `website/screens/home.png`, shopping list, scan to sell, utang, sales report
- [ ] Download link (APK on GitHub Releases or elsewhere) + contact (Facebook / Messenger / email)
- [ ] Mikkei reads every sentence and fixes anything not true for the shipped version
- [ ] Hosted (Netlify or Cloudflare Pages, free) + a decision note
- [ ] Tagalog version (later)
