# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Sari-sari store owners in the Philippines (and the family members and helpers who share the store's one phone), reading on an Android phone, often between customers. They want to know what Sarry does, whether it fits a small store with no internet budget, and how to install it.

## Product Purpose
The website explains Sarry, an offline Android inventory and selling app for sari-sari stores, and tells visitors how to install it. Success: a store owner understands it in seconds and installs the APK once the link exists.

## Positioning
Sarry was built and is used every day behind a real sari-sari store counter. It follows the store's own day (market run, rush hour, utang, closing) and speaks the store's words: utang, suki, listahan, tubo, sukli.

## Operating Context
One shared Android phone at the counter, often used one-handed. Utang is traditionally kept in a paper listahan notebook. Payments are cash, GCash or Maya. Internet and load may be unavailable.

## Capabilities and Constraints
- Sell by tapping a product photo or scanning a barcode with the phone camera; stock goes down by itself.
- Utang per customer with limits, overdue badges, SMS/chat reminders and partial payments.
- Low stock list, shopping list with prices, close-the-day summary, sales report (best sellers, busy hours, tubo).
- Counter Mode (helpers sell; prices and deletes need the owner's PIN), backups the owner shares anywhere.
- Fully offline, no account, no server, no ads, no analytics.
- Android only, installed from an APK (not on the Play Store). **The download link does not exist yet**: the site says "coming soon".
- Snap (identify items with no barcode) is coming soon. English today; Tagalog and Bisaya coming soon.
- Site stack: plain static HTML + CSS + a small plain JS file in `website/`, no build step (see `vault/02 Decisions/Website - plain HTML with Impeccable and Playwright.md`).

## Brand Commitments
- Name: Sarry. Mascot: Sarry the tindera (poses in `images/`). Logo files in `icons/logo/`.
- Colors and fonts come from the app (`design/DESIGN.md`): Sarry green `#1b7f4b`, yellow `#f6b93b`, Plus Jakarta Sans for titles, Inter for text.
- The app's own cartoon icons (`icons/*.svg`, with `-dark` versions).
- No emojis in text. Motion is short (150-250 ms), no springs or looping animations.
- Plain, friendly words; Filipino store terms kept as they are.

## Evidence on Hand
- Real app screenshots with sample data: `screens/*.webp` (credits in `screens/CREDITS.md`).
- **No user counts, ratings, reviews or testimonials exist. Never invent them.** No pricing.
- Contact details: none yet.

## Product Principles
1. Store owners first: say what it does in the store's own words.
2. Prove with the real app screens, not claims.
3. Honest about what isn't ready (download link, Snap, languages).
4. Works for someone on a cheap Android phone with a weak signal.

## Accessibility & Inclusion
Some users wear reading glasses: generous text size and contrast. Respect reduced motion. Works at 360 px wide.
