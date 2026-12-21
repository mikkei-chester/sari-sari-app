# AppBuildersPH post (draft, 2026-12-21)

Attach: the 6 Google Play pictures (`design/store/google-play/1-6`) + the 3 posts in `design/facebook/1.10/`.
Fill in the [brackets]. Not posted.

---

Hi AppBuildersPH! Sharing what I've been building for the past 2 months. Roast it, I'm ready.

**Sarry: an inventory app for sari-sari stores**

Our family runs a sari-sari store, and everything was in a notebook: stock, sales, and who has utang. Things got lost, and we never really knew our tubo. So I built an app for our own store, and I use it at our counter every day.

**What it does**
- Sell by scanning the barcode (stock goes down by itself), with sukli counted for you
- Utang list per customer: balances, partial payments, a polite reminder by SMS
- Low stock and expiry dates, shopping list, restock
- Daily and monthly reports: sales, tubo, cash in the drawer
- Snap: for items with no barcode (eggs, sugar by the 1/4 kilo), the camera recognises the item from photos you taught it
- Home screen widgets, PIN lock, Counter Mode for helpers, backups

**How it's built**
- Expo SDK 57 + Expo Router, TypeScript, React Native
- Offline-first: everything is in SQLite on the phone. No account, no server, works without signal
- Snap runs on the phone: a small TFLite image model turns photos into numbers and compares them. No cloud
- The only thing that goes online: when you scan a new barcode, it asks Open Food Facts for the product's name
- EAS builds, APK for testers (Android only for now)

**Honest part:** I'm a BSIT student, and I was learning React while building this. I built it with an AI coding assistant (Claude Code) as my pair programmer. I decided what to build, tested every change on the phone at our store, and I keep a dev log in Obsidian (41 days of notes, ~690 commits, from version 1.0 to 1.10 since October 17).

**Where I'd love feedback**
1. The APK is about 81 MB, mostly because of the camera and the image model. How would you trim it?
2. Snap still mixes up items that look alike. Any tips for on-device image matching?
3. Most store owners aren't techy and some are older. What would you change in the screens? (pictures attached)
4. I'm looking for Android testers before it goes on Google Play. If you want to try it, comment or message me.

Pictures use a sample store, not real customer data.

Website: [link] · Facebook page: [link]

Salamat sa pagbasa! Any criticism is welcome, that's why I'm posting here.
