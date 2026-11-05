---
date: 2026-10-18
status: decided
---
# Skip Graphify for now

## The question
CLAUDE.md planned to add Graphify (a code map tool) around v2. Add it now?

## Options I considered
- **A: Install Graphify.** Claude reads `GRAPH_REPORT.md` instead of source files. Another tool to install, learn and keep updated.
- **B: Keep using the Roadmap code map.** [[Roadmap]] already lists every file, db function and table, and is updated after every step.

## Decision
B. Skip Graphify for now.

## Why
The app is ~15 files; the Roadmap code map already lets a session start without reading all the code. Graphify only helps the AI, nothing changes in the app, and I don't have it installed.

## When I'd revisit this
If the code gets much bigger (e.g. 40+ files) or sessions start slowly again.

## Revisited 2026-11-05
The trigger was reached (177 code files, ~46,000 lines; the Roadmap was 55 KB). Still skipped: what had gotten slow was the Roadmap, not finding code (searching the code directly stayed quick). Instead the code map moved to [[Code Map]]: a hand-written Index (one line per file or group, ~5 KB) read at the start, the full rows below for when a task needs them. The finished step lists moved to [[Roadmap history]]. The Roadmap is now ~8 KB. If sessions still start slowly, try Graphify on a branch and compare.
