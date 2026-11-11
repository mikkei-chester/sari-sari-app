---
status: todo
version: later
group: Play Store
---
# Release on Google Play

The path from "APK on the family's phones" to "anyone can install Sarry from the Play Store". Planned 2026-10-25 (Mikkei: "if we were to ever ship the app out"). Nothing done yet.

## What we already have
- App name **Sarry**, package **`com.mikkei.sarry`** (permanent on Play: never change it), versions 1.x with versionCode.
- `eas.json` has a **production** profile that builds an **AAB** (the file Play wants). Today we build `preview` APKs.
- Offline app, no account, no server: the privacy answers are simple.

## Steps
1. **Play Console account** (Mikkei): one-time US$25, ID verification. Personal account (fine for a family app).
2. **Brand ready**: final logo + app icon (one symbol everywhere), see [[Feedback 2026-10-24]] / the logo directions.
3. **Store listing**: short + full description (English, maybe Tagalog), app icon 512×512, feature graphic 1024×500, 2–8 phone screenshots, category (Business / Finance), contact email.
4. **Privacy policy** (required, a simple web page): no data leaves the phone, camera only for barcodes and photos, notifications only for reminders, backups go where the user sends them.
5. **Data safety form + content rating + target audience** questionnaires in Play Console.
6. **Closed test (required for new personal accounts)**: at least **12 testers opted in for 14 days in a row**; then apply for production. Testers = family, friends, other store owners. Keep them active (if the count drops under 12 the clock may restart). [[Closed testing]]
7. **Production release**: `eas build -p android --profile production` → upload AAB (or `eas submit`). Play App Signing via EAS.
8. **After launch**: every update = a new versionCode; optional crash reporting ([[Crash reporting]]); optional over-the-air updates (expo-updates) later.

## In the app before going public
- Remove / hide anything only for testing (e.g. the Expo Go note in Settings is already Expo-Go-only).
- An **About** screen: version, privacy policy link, contact.
- Tagalog / Bisaya words, if the listing targets non-English users.
- First-time experience for a stranger (no family to explain): welcome + tour already exist; check they're enough.

## Sources (2026-10-25)
- Google's rule as reported by guides (verify in Play Console Help when we start): personal accounts made after Nov 13, 2023 need a closed test with 12 testers for 14 days before production.
