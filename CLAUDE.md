# Sari-Sari Store Inventory App

Mobile inventory app for a real sari-sari store in the Philippines, built by Mikkei. The developer is
also the user (and other store owners may use it later), so real store workflows come first, then
convenience and usability. Read this whole file at the start of every session.

## Stack (do not change without a note in `vault/02 Decisions/`)
- Expo **SDK 57**, default template (TypeScript + Expo Router). **Do not upgrade the SDK** — the
  developer's phone runs Expo Go for SDK 57.
- Screens live in `src/app/` (Expo Router: each file is a route; `_layout.tsx` wraps them).
- Local storage: `expo-sqlite`, offline-first, no server. Install libraries with `npx expo install`.
- Git + private GitHub repo, branch `main`.
- Windows machine, project at `D:\Projects\sari-sari-app`.

## Running the app
The developer runs `npx expo start` in their own terminal and tests on their phone with Expo Go.
**Never start the dev server yourself** (it never exits). Never run commands that move or delete
project folders while telling the developer the server can stay running — ask them to stop it first
(Windows locks files, causing `EPERM`).

## The developer
- Comfortable with JS (arrays, objects, DOM), knows some TypeScript, learning React while building.
  Keep types simple and explain new type syntax.
- Rusty on Promises / async-await / the event loop. Explain these when they come up.
- Learns by doing. For every change: explain what and why in plain words, keep code beginner-readable,
  no clever one-liners. Work in small steps the developer can test on the phone.

## Roadmap
- **v1:** product list, add product, sell (stock −1), restock, low-stock list
- **v2:** utang (credit) tracker: who owes what, mark as paid
- **v3:** daily sales totals, best-sellers, barcode scanning, backup/export
Feature specs: `vault/03 Features/`. Draft schema: `vault/06 Reference/Data Model.md`.

## The Obsidian vault (`vault/`) — keep it updated, this is required
The vault is the project's memory. Before work, read what's relevant; after work, update it.
Folders: `01 Dev Log/` (one note per day), `02 Decisions/`, `03 Features/`, `04 Learning/`,
`05 Bugs/`, `06 Reference/` (data model, commands, code map), `Templates/`; `00 Home.md` is the dashboard.

**Before starting a task**
1. Read `vault/Roadmap.md` first: it is the checkpoint (where we are, patterns, next step). Then the
   **Index** of `vault/06 Reference/Code Map.md` (open a file's Details row only when the task touches it).
   Then read only the feature note for the task. Don't re-read source files the code map already
   describes unless the task changes them.
2. Check `vault/02 Decisions/` before suggesting a different library or approach.
3. Check `vault/05 Bugs/` before debugging — it may already be solved.
4. If `graphify-out/GRAPH_REPORT.md` exists, read it before searching source files. (Graphify is
   skipped for now; see `vault/02 Decisions/Skip Graphify for now.md`.)

**After finishing a task (every time, without being asked)**
1. **Dev log:** append to `vault/01 Dev Log/YYYY-MM-DD.md` (today's date; create it with the
   frontmatter `date`, `summary`, `hours` if missing). Under "What I did", add one line per change.
2. **Feature:** tick the matching "Done when" checkboxes; set frontmatter `status` to `todo`,
   `doing`, or `done`.
3. **Bugs:** any error we hit and fixed gets a note in `vault/05 Bugs/` named after the error
   (sections: Error message, Cause, Fix, Lesson), with `status: fixed` or `open`.
4. **Decisions:** any library/approach choice gets a note in `vault/02 Decisions/`
   (Question, Options, Decision, Why).
5. **Learning:** a React/TS concept used for the first time gets a note in `vault/04 Learning/`
   (In my own words, Smallest example, Where I used it, Gotchas; frontmatter `confidence: 1`).
6. **Plan:** tick the step in `vault/Roadmap.md`, move the ▶ marker to the next step, and update its
   "Where we are" and `last_commit` if they changed; a new or changed file updates its line in the Code Map
   (Index AND Details). (Also tick the week plan if the step is in it.)
Use Obsidian `[[wikilinks]]` between notes. Keep notes short and in plain language.
Never invent notes about work that wasn't done.

## Git
After each step that works on the phone: `git add .` and `git commit -m "<short what-works-now>"`.
Push at the end of a session (`/wrap`). Never force-push. Never commit secrets.

## Rules
- Don't invent files, functions, tables or APIs. If unsure, read the code or ask.
- One feature at a time. Don't refactor unrelated code.
- If stuck after two attempts on the same error, stop, explain what was tried, and ask.

## Context and token habits (why: `vault/06 Reference/Context and Token Habits.md`)
- One task per session. When it's done, run the `/wrap` steps, then say: "Safe to /clear before the next task."
- Mid-task with a large context (about half full, or a long session): say so once and suggest
  `/compact` with a focus line (current task, files changed, open bugs, next step). Don't nag.
- Before the developer steps away from a long session, remind them: `/wrap` if done, `/compact` if not.
- Don't suggest switching models mid-session; suggest a new session instead.
- Don't edit CLAUDE.md, skills, MCP servers or plugins mid-task unless asked; do it at a session start or after `/wrap`.
- Read narrowly: vault notes and the Code Map (or graph report) first, then only the files the task touches.
  Never all of `src/` or whole large files unless needed.
- Use a subagent for big read-only research or exploring many files.
- Anything worth remembering goes in the vault before `/clear`, not only in chat.
- Phone safety: Sarry's store data lives on the phone. Use `adb` / `scrcpy` only when asked.
  Read-only looks (`adb devices`, `adb logcat`, screenshots) are fine. Tapping, typing and display
  tests (dark mode, text size, screen size: put them back after) are allowed **in Sarry Dev only**
  (`com.mikkei.sarry.dev`): check it is the app in front before every tap, and on the home screen only
  look. Never tap, type or change anything in the store app (`com.mikkei.sarry`), never uninstall,
  clear app data or install over it, and never type the PIN.
