---
date: 2026-12-29
status: fixed
---
# Payments to check row touches the tiles

## Error message
None, it only looked wrong: on Home the "1 GCash / Maya payment to check" row sat right on top of the tiles, with a big gap above it.

## Cause
The row had `marginTop: 10`, but the money card above already has `marginBottom: 12`. So 22 above and 0 below.

## Fix
`src/components/UnseenPayments.tsx`: `marginBottom: 12` instead of `marginTop: 10`. Seen on the Infinix: the same gap above and below.

## Lesson
On Home each block keeps the gap BELOW itself. A new block there gets a `marginBottom`, no `marginTop`.
