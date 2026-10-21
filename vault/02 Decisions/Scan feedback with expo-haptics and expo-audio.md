---
date: 2026-10-21
---
# Scan feedback with expo-haptics and expo-audio

## Question
How to beep + vibrate on a scan ([[Release 1.2.0 - Ready for the store]] item 2)?

## Options
- expo-haptics + expo-audio (official Expo, in Expo Go) + our own 4 KB beep.wav.
- Vibration API only (react-native `Vibration`): no sound, rough patterns.
- expo-av: older, being replaced by expo-audio.

## Decision
expo-haptics + expo-audio (Mikkei approved). Config plugin set to `recordAudioAndroid: false`, `enableBackgroundPlayback: false`: no microphone permission, no background service.

## Why
Small, official, works in Expo Go; no mic permission keeps the Play Store Data safety form simple. All calls in `src/feedback.ts`; the beep can be turned off (Settings → Scan sound), vibration always on.
