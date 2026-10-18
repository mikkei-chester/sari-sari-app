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
