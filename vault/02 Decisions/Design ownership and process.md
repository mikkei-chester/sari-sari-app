---
date: 2026-10-20
status: decided
---
# Design ownership and process

## Question
Who makes the design decisions for the Sarry redesign, and how?

## Options
1. Mikkei designs every screen, Claude builds it.
2. **Claude owns the design decisions**; Mikkei supplies references and judges the results on the phone.

## Decision
Option 2, with Option A for the toolkit: our own design system, no NativeWind or gluestack install ([[Own design system, no UI library]]).

## How every design change goes
1. Read [[Design References]] and stay within [[Design Brief]].
2. Before redesigning a screen: describe **2 short design directions** and recommend one. **Wait for Mikkei's pick.**
3. Build it, then ask Mikkei for a **phone screenshot** and critique it against the Design Brief: spacing, text size, contrast, dark mode.
4. Record the design choice in `02 Decisions/`.

## Sources (read, don't install)
- gluestack-ui docs: component variants, states, accessibility.
- rnui.dev: motion and interaction. Say which libraries an entry needs before using it; no Skia without Mikkei's OK.
- New links or screenshots from Mikkei → [[Design References]] with one line on what Mikkei liked.
