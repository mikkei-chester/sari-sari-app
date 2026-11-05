# Sari-Sari Store Inventory App

Read this first. It is the source of truth for this project.

## What this project is
A mobile inventory app for a real sari-sari store (Philippines), built by Mikkei.
The developer is also the user but might be also used another user in particular, so practical store workflows come first and the later comes with convenience and usability.

## Tech stack
- React Native via **Expo** (default `create-expo-app` template), tested with **Expo Go** on a phone
- **TypeScript** (developer knows the basics; keep types simple, explain new type syntax)
- Navigation: **Expo Router** (file-based routes in the `app/` folder)
- Local storage: **expo-sqlite** (offline-first, no server)
- Version control: **Git + GitHub**, commit after every working step

## About the developer
- Comfortable with JS fundamentals (arrays, objects, DOM) and knows a bit of TypeScript. Learning React while building.
- Rusty on Promises / async-await / event loop. Explain these when they come up.
- Learns by doing: explain *why*, keep code beginner-readable, avoid clever one-liners.

## Rules for AI assistants
1. Check `02 Decisions/` before suggesting a different library or approach.
2. Check `05 Bugs/` before debugging. The same bug may already be solved.
3. Don't invent files, functions, or tables that don't exist. If unsure, read the code or ask.
4. Keep changes small: one feature at a time (see `03 Features/`).
5. After a session, suggest a short entry for `01 Dev Log/`.

## Roadmap
- **v1 core:** product list, add product, sell (stock -1), restock, low-stock list
- **v2:** utang (credit) tracker: who owes what, mark as paid
- **v3:** daily sales totals, best-sellers, barcode scanning, backup/export

## Vault map
| Location | Purpose |
|---|---|
| `00 Home.md` | Dashboard |
| `01 Dev Log/` | One note per coding day |
| `02 Decisions/` | Why we chose X over Y |
| `03 Features/` | One note per feature, with status |
| `04 Learning/` | React/JS concepts, with confidence 1-5 |
| `05 Bugs/` | Bug journal: error, cause, fix |
| `06 Reference/` | Data model, commands, links |
| `Templates/` | Note templates |

## Graphify (skipped for now)
Decided 2026-10-18: not installed. Revisited 2026-11-05 (177 files): still skipped; the code map moved to
`vault/06 Reference/Code Map.md` (a short Index on top) so session starts stay light.
See `vault/02 Decisions/Skip Graphify for now.md`. Revisit if the code gets much bigger.


---

Mobile inventory app for a real sari-sari store in the Philippines. The developer (Mikkei) is also the
user, so real store workflows come first. Read this whole file at the start of every session.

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
- Rusty on Promises / async-await / the event loop.
- Learns by doing. For every change: explain what and why in plain words, keep code beginner-readable,
  no clever one-liners. Work in small steps the developer can test on the phone.

## Roadmap
- **v1:** product list, add product, sell (stock −1), restock, low-stock list
- **v2:** utang (credit) tracker
- **v3:** daily sales totals, best-sellers, barcode scanning, backup/export
Feature specs: `vault/03 Features/`. Draft schema: `vault/06 Reference/Data Model.md`.

## The Obsidian vault (`vault/`) — keep it updated, this is required
The vault is the project's memory. Before work, read what's relevant; after work, update it.

**Before starting a task**
1. Read `vault/Roadmap.md` first: it is the checkpoint (where we are, patterns, next step). Then the
   **Index** of `vault/06 Reference/Code Map.md` (open a file's Details row only when the task touches it).
   Then read only the feature note for the task. Don't re-read source files the code map already
   describes unless the task changes them.
2. Check `vault/02 Decisions/` before suggesting a different library or approach.
3. Check `vault/05 Bugs/` before debugging — it may already be solved.
4. If `graphify-out/GRAPH_REPORT.md` exists, read it before searching source files.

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
