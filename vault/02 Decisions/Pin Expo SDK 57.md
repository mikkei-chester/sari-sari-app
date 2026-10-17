---
date: 2026-10-17
status: decided
---
# Pin Expo SDK 57

## The question
Which Expo SDK should the project use?

## Options I considered
- **Latest SDK** (what `npx create-expo-app@latest` makes): newest features, but the Expo Go app from the Play Store can't open it.
- **SDK 57**: the version the Play Store's Expo Go supports.

## Decision
Pin the project to SDK 57: `npx create-expo-app@latest sari-sari-app --template default@sdk-57`.
Don't upgrade the SDK until this note is revisited.

## Why
I test on my phone with Expo Go, and Expo Go only runs the SDK it was built for. A newer project
gave [[Project is incompatible with this version of Expo Go]].

## When I'd revisit this
When the Play Store's Expo Go updates to a newer SDK. Then upgrade the project to match.
