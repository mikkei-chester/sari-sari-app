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

## Update 2026-10-22: the sarry-design skill
The rules above, the look tokens, the shared components and the lessons from past design decisions are now one project skill: `.claude/skills/sarry-design/SKILL.md` (made from Mikkei's general "mobile-app-design" skill, tailored to Sarry). Claude uses it for any review / polish / new screen / motion work. It overrides the general skill for this project.

## Update 2026-10-22: design/DESIGN.md
One file for the whole design system: `design/DESIGN.md` (extracted from `src/theme.ts`, the components and the decisions). The sarry-design skill reads it first and keeps it in sync. Next: upload it to Google Stitch as Sarry's design system and generate comparison mockups (after Mikkei rotates the Stitch API key). Figma MCP: not now (no Figma files to read); revisit if designs move to Figma.

## Update 2026-10-22: users first
Mikkei: the design must be catered to the users; when their opinions come, we update it. Order: real users' feedback → Mikkei's references → DESIGN.md / the skill → outside references. Tools: Stitch (connected), Figma remote MCP later (free, only when there's a file to read), Mobbin only by screenshots (no unofficial MCP).
