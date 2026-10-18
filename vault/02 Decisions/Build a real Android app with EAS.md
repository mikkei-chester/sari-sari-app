---
date: 2026-10-18
status: proposed
---
# Build a real Android app with EAS

## The question
The app only runs inside Expo Go, connected to the computer. Helpers can't use it without that, and [[Cannot connect to Expo CLI]] keeps happening. Should we build a real Android app (an APK file)?

## Options I considered
- **A: Keep using Expo Go.** Free, no account, but needs the computer running `npx expo start`, and the connection drops.
- **B: Build an APK with EAS Build** (Expo's build service, free tier). The phone gets a normal app icon, works without the computer, no "Cannot connect".
- **C: Build locally with Android Studio.** No account, but a big install and much harder on Windows.

## Decision
**Proposed: B.** Mikkei decides, because it needs his Expo account and a permanent Android package name. Steps: [[Build the Android app]].

## Why
It's the official Expo way, it builds in the cloud (no Android Studio), and the free tier is enough for a few builds a month. The app code doesn't change.

## When I'd revisit this
If the free build queue is too slow, or if the app should go on the Play Store (then: an AAB build + a Google Play developer account).
