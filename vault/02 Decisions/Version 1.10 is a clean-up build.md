---
date: 2026-12-21
status: decided
---
# Version 1.10 is a clean-up build

## The question
Build the 6 features in [[Version 1.10 plan]] first, or ship what's already built as 1.10 now?

## Options I considered
- **A:** Keep 1.10 = practice store, kuha sa tindahan, GCash check, report a problem, utang privacy, Snap rule (8-10 sessions before a build).
- **B:** 1.10 = everything built since 1.9.0 + open bugs fixed or closed + privacy wording; the 6 features become 1.11.

## Decision
B (Mikkei, 2026-12-21).

## Why
A usable new version in days, not weeks. The work since 1.9.0 (expiry fixes, names online, Train Snap, audit fixes) is already built and waiting; adding 6 new features on top would pile more untested code into one build.

## When I'd revisit this
If a bug found in the clean-up needs a feature from the 1.11 list to fix it.
