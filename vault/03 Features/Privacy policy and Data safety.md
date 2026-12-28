---
status: todo
version: later
group: Play Store
---
# Privacy policy and Data safety

Part of [[Future Roadmap]] (Play Store). **Don't build yet.**

## Why it matters
Google requires both; they also tell users their data stays on the phone.

## What exists now
The website has a privacy page. It says "Nothing" under "What Sarry sends": true for 1.9.0, **not true anymore for the next build** ([[Names from the barcode - online, only when turned on]]).

## Change these together with the next build (draft, Mikkei reads first)
**Privacy page, "What Sarry sends":**
> Nothing about your store. Sarry has no account, no server and no ads, and it doesn't collect analytics. It works without internet.
>
> If you turn on "Find names online", Sarry sends the barcode number of a new item you scan and the app's name and version to Open Food Facts (openfoodfacts.org), a free product list, to find its name. Like any website, they can see your internet address. It's off until you turn it on, and you can turn it off in Settings → Scanning.

Also there: "everything stays on your phone" → "your store's data stays on your phone", and a new date.

**Play Store Data safety form:** check its questions again about the barcode number and the internet address. Don't answer "no data leaves the phone" without reading them.

**Store page:** credit "Names found online come from Open Food Facts, under the Open Database License (ODbL)".

## Done 2026-12-21 (Mikkei approved the words)
- App: Welcome's `dataText` now says "Your store's data stays on this phone" (ships in 1.10).
- Website (`D:/Projects/sari-sari-website`, branch `website`): privacy page "What Sarry sends", short version line and page description, plus the FAQ "Do I need internet or load?". **Committed, NOT pushed:** push (it auto-deploys) on the day the 1.10 APK goes on the website, and set "Last updated" to that day first.
- What the lookup sends (checked in `src/onlineName.ts`): the barcode, and the header `Sarry/<version> (Android; <Sarry's Facebook page>)`.
- Play Store Data safety form and store page credit: no Play listing yet, still to do then. The app already credits Open Food Facts.

## Done when
- [ ] Privacy page, Data safety form and store page changed with the build that has online names (privacy page + FAQ ready, push with 1.10; Data safety + store page when there's a Play listing)
- [ ] Decided after real use in the store (or when users ask)
