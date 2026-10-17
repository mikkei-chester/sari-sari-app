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
- [x] **Days 2–3 — [[Product List]]**: define a `Product` type, show hardcoded fake products with `FlatList` in `src/app/index.tsx`
- [x] **Days 4–5 — [[Sell and Restock]] in memory** (one screen, `useState`) — order changed, see [[SQLite before second screen]]
	- [x] Red stock number when low ([[Product List]])
	- [x] Sell 1 button, can't go below 0
	- [x] Restock button with a typed quantity
- [ ] **Days 6–7 — Save to SQLite + more screens**: refresh [[Async and Await]]
	- [x] Connect expo-sqlite, read products from the database
	- [x] Sell / restock saved in SQLite (`sales`, `restocks` rows)
	- [x] [[Add Product]] screen (`src/app/add.tsx`)
	- [x] [[Low Stock List]] screen
	- [ ] Edit / delete a product

Next steps after week 1: [[Roadmap]]

All commands: [[Commands]]

## Rules of thumb
- Stuck 20+ minutes → write it in `05 Bugs/` (what I tried) → ask for help with that note.
- Something works → commit.
