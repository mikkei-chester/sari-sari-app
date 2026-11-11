---
name: next
description: Start a work session on the sari-sari app - read the vault, report where things stand, and propose the next small task.
---

Start a work session.

1. Read `CLAUDE.md` and `vault/Roadmap.md` (the checkpoint: status, patterns, ▶ next step), then only the
   **Index** part of `vault/06 Reference/Code Map.md`.
   Then read only: the newest note in `vault/01 Dev Log/` ("Next session" part), any `vault/05 Bugs/`
   notes with `status: open`, and the feature note for the ▶ step. Skip source files the code map
   already describes until the task needs them.
   Also read `vault/Conversations.md`. If I named a conversation (a row there), read only that
   row's "Reads only" notes instead of the ▶ step's, and aim the task at that row's end goal.
2. If `graphify-out/GRAPH_REPORT.md` exists, read it.
3. Run `git status` and `git log --oneline -5` to see what actually changed.
4. Tell me in a few lines:
   - where we are (what's done, what's in progress)
   - any open bugs
   - **the next small task** (doable and testable on my phone in under an hour), with its feature note
5. Explain the plan for that task in plain words: which files change and which React/TS concept
   it uses. Wait for me to say go before editing code.

If I passed arguments, treat them as the task I want instead: $ARGUMENTS
