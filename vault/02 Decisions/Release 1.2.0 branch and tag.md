---
date: 2026-10-21
---
# Release 1.2.0 branch and tag

## Question
How to version and track the "ready for the store" work ([[Release 1.2.0 - Ready for the store]])?

## Options
- Keep working on `main` like before.
- A release branch, merged when done, with a tag.

## Decision
- Version **1.2.0** (`app.json`), Android **versionCode 4** (1.1.0 was 3). Package stays `com.mikkei.sarry`, same EAS signing key → installs over the old app and keeps the data.
- Branch **`release/1.2.0`** from `main` (it includes the 2026-10-21 features: sukli, goal, undo toast, phone + limit, summary).
- When items 1–13 pass on the phone: merge into `main`, tag **`v1.2.0`**, push the tag.

## Why
First version real users depend on: a branch keeps `main` safe while things are half done, and the tag marks exactly what's installed in the store.
