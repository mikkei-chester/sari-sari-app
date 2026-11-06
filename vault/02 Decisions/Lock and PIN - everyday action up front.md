---
date: 2026-11-06
status: built, not tested on the phone
---
# Lock and PIN - everyday action up front

## Question
Lock & PIN had a wall of text and three equal full-width buttons (Change PIN, Remove PIN, new recovery code). Counter Mode sat there as a text paragraph. How to calm it?

## Options
- **A: status rows.** Change PIN stays; rare, risky actions go behind a More sheet; shorter text; Counter Mode with its icon.
- **B: helper-first.** Counter Mode on top as the main action.

## Decision
A (Mikkei's pick). Nothing removed: Remove PIN and the new recovery code are in the More sheet and still ask the PIN first. Counter Mode stays on this screen (it is the "give the phone to a helper" lock; Home and More also start it, see [[Keep all fast operations on Home]]). The "no recovery code" warning stays visible on the card.

## Why
Rare and destructive actions should not look as loud as the everyday one.
