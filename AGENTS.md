# Sarry: read this first (every AI agent)

Sarry is a real sari-sari store's inventory app. **Read `CLAUDE.md` in full before any work**: it has the
project's rules, and they win over the general Expo advice further down this file.
Then read "Where we are" in `vault/Roadmap.md`.

## Safety rules (never break these)

- **The store app is off limits.** `com.mikkei.sarry` holds the store's real data. Never tap, type or
  change anything in it, never uninstall it, clear its data or install over it, and never type the PIN.
- **Use `adb` / `scrcpy` only when Mikkei asks.** Read-only looks (`adb devices`, `adb logcat`, screenshots)
  are then fine. Tapping, typing and display tests are allowed in **Sarry Dev only**
  (`com.mikkei.sarry.dev`): check it is the app in front before every tap, and put display settings
  back after. On the home screen, only look.
- **Never start the dev server** (`npx expo start`). Mikkei runs it.
- **Do not upgrade the Expo SDK** (it stays on 57).
- Never force-push. Never commit secrets.

## Working with other agents

- Only one agent edits a checkout at a time. A second one that must edit uses its own worktree and branch.
- If you were asked to review or advise, do not edit files, commit or push. Report what you found,
  with the file and line.
- If you did edit, follow "After finishing a task" in `CLAUDE.md` (vault notes, dev log).

---

This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
