# Commands

## Project setup (Day 1)
Needs Node.js (LTS) installed. Install **Expo Go** on your phone from the Play Store.

> **Note:** the phone's Expo Go supports **SDK 57 only**, so the project is pinned to SDK 57 (see [[Pin Expo SDK 57]]). Plain `create-expo-app@latest` makes a newer SDK that Expo Go can't open.

```bash
npx create-expo-app@latest sari-sari-app --template default@sdk-57
cd sari-sari-app
npx expo start
```
Scan the QR code with Expo Go. Phone and computer must be on the same Wi-Fi.
If it won't connect: `npx expo start --tunnel`

Once it runs, clear the example screens (they get moved to `app-example/` for reference):
```bash
npm run reset-project
```
You're left with `src/app/index.tsx` (your first screen) and `src/app/_layout.tsx` (wraps all screens).
Stop the Expo server (Ctrl+C) before running this, or Windows locks the files (see [[EPERM operation not permitted, rename src]]).

## Git + GitHub (Day 1)
Run `git status` in the project folder. If it says "not a git repository", run `git init` first. Make a **private** repo on github.com named `sari-sari-app` (no README), then:
```bash
git add .
git commit -m "start project from expo template"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/sari-sari-app.git
git push -u origin main
```
After that, every time something works:
```bash
git add .
git commit -m "short description of what works now"
git push
```

## Phone testing
See and control the phone from the laptop, record demos, grab crash logs: [[Phone Testing with scrcpy]].

## Claude Code sessions
One task per session: `/wrap` then `/clear` when done, `/compact` only mid-task. Why: [[Context and Token Habits]].

## Expo Router in one line
Each file in `src/app/` is a screen: `src/app/index.tsx` → home, `src/app/add-product.tsx` → `/add-product`.

## Add libraries (always use `npx expo install`, not `npm install`)
```bash
npx expo install expo-sqlite          # Days 6–7
npx expo install expo-camera          # v3 barcode scanning
```

## Graphify (later, around v2)
```bash
pip install graphifyy && graphify install
```
Then, in your AI coding tool, inside the app folder:
```
/graphify .
```
Re-run with `--update` after big changes.

## Links
- Expo docs: https://docs.expo.dev
- expo-sqlite: https://docs.expo.dev/versions/latest/sdk/sqlite/
- React docs: https://react.dev/learn
