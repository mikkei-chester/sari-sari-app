Paste everything below the line into Claude Code the first time you run it in the project.

---

This is our first session. Read CLAUDE.md fully, then do this one-time setup:

1. Add these lines to `.gitignore` (keep what's already there):
   ```
   # Obsidian per-device state
   vault/.obsidian/workspace*.json
   vault/.obsidian/cache
   vault/.trash/
   # Graphify output (rebuilt from code)
   graphify-out/
   ```
2. Delete `vault/CLAUDE.md` — the project root `CLAUDE.md` replaces it. In `vault/00 Home.md`,
   remove the `[[CLAUDE]]` link sentence.
3. The vault notes were written before we knew this template uses `src/app/`. Update any mention of
   `app/index.tsx` or `app/` screens in the vault to `src/app/...`. Update
   `vault/06 Reference/Commands.md` so the create command is
   `npx create-expo-app@latest sari-sari-app --template default@sdk-57`, and add a note that the
   phone's Expo Go supports SDK 57 only.
4. Add a decision note `vault/02 Decisions/Pin Expo SDK 57.md`: Play Store Expo Go supported SDK 57
   while `create-expo-app@latest` made a newer SDK, so we pinned 57; revisit when Expo Go updates.
5. Write bug notes in `vault/05 Bugs/` for what went wrong on Day 1 (all fixed):
   - "Project is incompatible with this version of Expo Go" → project SDK newer than Expo Go →
     recreated with `--template default@sdk-57`.
   - "EPERM operation not permitted, rename src" during `npm run reset-project` → Expo server was
     running in another terminal and locked files → stop the server before moving/deleting files.
   - "npm error could not determine executable to run" → typed `npx run` instead of `npm run`.
   - "Cannot find module scripts/reset-project.js" → the reset had already run (it moves its own
     script) → nothing to fix.
6. Update `vault/01 Dev Log/2026-10-17.md`: Day 1 done (Node, Expo Go, project on SDK 57, first
   screen "Sari-Sari Inventory 🏪", pushed to GitHub, vault moved into the repo, Claude Code set up).
   Tick the Day 1 items in `vault/Week 1 Plan.md`.
7. Commit with message "set up vault in repo and Claude Code workflow" and push.
8. Tell me what you changed in a short list, then tell me what Day 2's first task is (don't start it).
