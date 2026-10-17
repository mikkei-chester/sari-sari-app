# Week 1 Plan — get v1 running on my phone

Goal: by day 7, a real (ugly is fine) app that tracks stock and keeps data after closing.

## Decided already
[[Use Expo]] · [[Local SQLite, no server]] · [[Default template - TypeScript and Expo Router]] · [[Git and GitHub from day one]]

## Days
- [x] **Day 1 — Setup**
	- [x] Install Node.js (LTS) on the computer, Expo Go on the phone
	- [x] `npx create-expo-app@latest sari-sari-app --template default@sdk-57`, then `npx expo start`, scan QR ([[Pin Expo SDK 57]])
	- [x] `npm run reset-project` to clear the examples
	- [x] Change the text in `src/app/index.tsx`, see it update on the phone
	- [x] Make a private GitHub repo, first commit + push
	- [x] Write the dev log
- [ ] **Days 2–3 — [[Product List]]**: define a `Product` type, show hardcoded fake products with `FlatList` in `src/app/index.tsx`
- [ ] **Days 4–5 — [[Add Product]] + [[Sell and Restock]]**: buttons that change stock with `useState` (in memory only). Add a second screen file in `src/app/`.
- [ ] **Days 6–7 — Save to SQLite**: refresh [[Async and Await]], connect expo-sqlite, add the [[Low Stock List]]

All commands: [[Commands]]

## Rules of thumb
- Stuck 20+ minutes → write it in `05 Bugs/` (what I tried) → ask for help with that note.
- Something works → commit.
