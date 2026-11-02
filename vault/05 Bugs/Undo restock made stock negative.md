---
date: 2026-11-02
status: fixed
---
# Undo restock made stock negative

## Error message
No error. +1 restock, sell it, then Undo the restock: stock −1. Found in [[Sarry Audit 2026-11-02]] (risk 9).

## Cause
`undoRestock` subtracted the restocked pieces without checking what was left.

## Fix
`stock = MAX(0, stock - ?)`. Same commit as the Home restock toast with Undo (1265bd2), which replaced the "Added to stock" popup.

⚠ Not tested on the phone yet.

## Lesson
Every "take back" needs a floor.
