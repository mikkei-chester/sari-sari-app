---
date: 2026-11-17
---
# Utang widget shows no names by default

## Question
The Utang widget showed "who owes the most" by name and amount on the phone's home screen. Keep it?

## Options
- Keep the name always.
- Never show names.
- **Names off by default, a switch to turn them on.**
- Names only when the app lock is off.

## Decision
Off by default; Settings → Safety and data → "Names on the Utang widget" turns them on
(setting `widget_show_names`). Off = the widget shows the total and how many people owe.

## Why
The home screen is seen by anyone at the counter, and an utang is private (Data Privacy Act, and the
NPC's actions against debt shaming: [[Sarry Going Public Plan 2026-11-17]] section 2.1). Owners who
want the name can still have it. Existing phones also lose the name until the switch is turned on.
