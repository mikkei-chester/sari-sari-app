---
date: 2026-10-29
---
# Website interactive parts

## Question
Which interactive or animated parts should the website have (Mikkei asked for ideas like a Sarry animation video)?

## Options
- Try-it demo: a small working copy of Home in the store window
- Sarry changes pose per section of the day story
- The day story's background follows the time of day
- Tappable listahan (mark paid)
- A short screen-recorded app video (not picked yet)

## Decision
Mikkei picked the first four (2026-10-29). Built in plain JavaScript (`website/demo.js`, no library):
- **Try-it demo** (hero): tap an item → stock −1 (red at 5 or less, disabled at 0), drawer counts up in whole pesos (240 ms), ✓ on the card, "Sold Egg · ₱10.00 / Undo" message. Sample store, same numbers as the screenshots. Text ≥ 11 px (the checker caught 8 px text).
- **Sarry poses**: listahan (6 AM), scanning (10 AM), pointing (2 PM), counting (9 PM); each pops in once (240 ms, no bounce, no loop).
- **Sky**: the day section's background goes sunrise → day → afternoon → evening as you scroll (`IntersectionObserver`, 250 ms color change).
- **Listahan**: tap a name to mark it paid / unpaid.
- Also added the Low Stock screenshot at 6 AM, next to the shopping list.

## Why
Store owners feel the one-tap selling before installing. Motion follows [[no-emojis-quick-motion]] rules (short, no loops) and is off for people who turned on "reduce motion". Without JavaScript the page still reads fine.
