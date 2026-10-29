---
date: 2026-10-29
---
# More: a "For troubleshooting" group

## Question
Error log and Snap test sat in the store tools grid between Backup and Transactions. They're for finding problems, not for running the store ([[UX audit 2026-10-29]] #5).

## Options
- Leave them in the grid.
- Hide them (= removing, not allowed without asking).
- Move them to their own small group at the bottom of More, as rows like Settings.

## Decision
The third (Mikkei, away: "you can do so with that changes"). Nothing removed: same screens, same conditions (Snap test still only in Sarry Dev with Show Snap details on).

## Why
Fewer cards in the grid = the store tools are found faster (Hick's law), and Dad doesn't tap Error log by mistake. Rows at the bottom are quieter than cards, which fits tools you rarely need. Revert = one commit.

Links: [[Error log in a file]] · [[Keep all fast operations on Home]]
