---
date: 2026-10-17
status: decided
---
# Default template: TypeScript + Expo Router

## The question
Start from the default `create-expo-app` template, or the `blank` JavaScript one?

## Options I considered
- **blank (JavaScript):** one empty screen, no types, add navigation myself later.
- **default (TypeScript + Expo Router):** types and navigation already set up, but comes with example screens.

## Decision
Default template.

## Why
- I know some TypeScript, and types catch inventory mistakes early (typos in field names, a string where a number should be).
- Expo Router is already wired in, so the navigation question is settled: each file in `src/app/` is a screen.
- The example screens get cleared with `npm run reset-project` on Day 1.

## Rules for myself
- Keep types simple: define a `Product` type once and reuse it.
- Stuck on a type for 15+ minutes → use a simpler type, note it in `05 Bugs/`, fix it later.

## When I'd revisit this
Never, probably. TypeScript only gets more useful as the app grows.
