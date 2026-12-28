---
date: 2026-12-12
---
# Hide what is in the way, only while it is in the way

## Question
Gemini's live QA (2026-12-12) found two crowded spots: on Home, Sarry's greeting and the Close the day card stay above the search while the keyboard is open (results get about 200 px), and Low Stock / Utang show the first-time tip Sarry right above the empty-state Sarry.

## Options
- Remove the greeting / tip from those screens.
- Scroll the list so the search sits at the top (doesn't work when there are only a few results: the list is too short to scroll).
- Hide them only while they are in the way.

## Decision
Hide them only while they are in the way:
- Home: while a search is typed, the greeting is hidden (`display: "none"`, still mounted so her state stays) and the Close the day card steps aside. Clearing the search brings both back.
- Low Stock / Utang: the first-time tip shows only when the list has rows. It is still there (not dismissed) the first time something is low or someone owes.

## Why
[[Keep all fast operations on Home]]: nothing gets removed. The Close the day card is back the moment the search is cleared, and the tip still teaches the list once there is a list to teach.
