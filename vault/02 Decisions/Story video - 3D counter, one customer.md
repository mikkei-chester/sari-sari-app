# Story video: 3D counter, one customer

**Question:** [[Promo video - counter rush]] lists features like slides. How do we show Sarry in use, flowing from
one thing to the next, when it has so many features?

**Options:** A, one phone on a 3D store counter while one sale happens. B, clips filmed in the real store.

**Decision (2026-12-23, Mikkei):** A, highlighting only some features, plus the shopping list.
- **Full moment each:** scan to sell, sukli, utang, tubo, low stock → [[Shopping List]].
- **Quick tiles near the end (Claude's pick):** price check, restock, expiry dates, GCash QR, expenses, backup.
- **Last lines:** works without internet, free to try, for Android.

**Why:** a moment from the store teaches how to use the app; every feature at full length would be too long to watch.

**How:** `design/video/story/make_story.py` makes `design/video/sarry-story.mp4` (33.5 s). three.js 0.188 (MIT) only
draws the video, it is not in the app. Screens are Sarry screenshots and the website's sample screens (made-up store); the
"before" numbers (₱20 basket, ₱265 utang) are painted on them. No clips from other people's videos.
Not posted; Mikkei hasn't watched it yet.
