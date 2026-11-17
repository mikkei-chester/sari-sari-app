---
status: todo
version: 1.10
---
# Practice store

Row 1 of [[Version 1.10 plan]]. Direction B picked: [[Practice store - 3 tasks that tick themselves]].

## What it is
Welcome step 2 gets a third choice, **Try a practice store first**. Sarry switches to a separate
database file with ~10 common products (prices set, some stock, 1 low) and 1 utang customer.
A bar on top of every screen: "PRACTICE STORE · not saved · Start my store ›".
A card on Home: Sarry + "Try these 3 with me", 3 tasks that tick themselves, a progress bar:
1. Sell 1 item
2. Put an item on a customer's utang
3. Restock 1 product
The [[Feature tour]] coach mark lights the button for the current task. All 3 done → "You're ready!"
with **Start my real store** (deletes the practice file, back to Welcome step 2) and Keep practising.
Also reachable later from Learn Sarry (to teach a helper or a parent without touching real sales).

## Rules
- Practice file only: `SQLiteProvider databaseName` switches; the real file is never opened for writing while practising.
- Backup, restore, export, Start fresh, widgets refresh, reminders: off in practice ("Not in the practice store").
- Simple mode / Sarry / no emojis / quick motion rules as everywhere.

## Steps (build one at a time)
1. Switch the database file (setting kept in the REAL db or SecureStore, so the app reopens in the right store) + sample data + the bar + Start my real store. Block backup / export / widgets in practice.
2. The Home task card; tasks tick from real events (sale saved, utang added, restock saved).
3. Tour light on the current task's button; "You're ready" screen.
4. Learn Sarry entry "Practice store".

## Open questions (answer before step 1)
- Where to keep "practice is on" so a crash or reopen lands back in the right store.
- What the sample products are (generic names only, no brand logos).

## Done when
- [ ] Step 1 built + tested: practice sales never show in the real store, widgets or a backup
- [ ] Step 2 built + tested: each task ticks right after doing it
- [ ] Step 3 built + tested: the light finds the button; You're ready → real store, practice file gone
- [ ] Step 4 built + tested
- [ ] Dark mode + Extra large checked from screenshots
