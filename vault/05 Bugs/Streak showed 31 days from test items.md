---
date: 2026-11-01
status: fixed
---
# Streak showed 31 days from test items

## Error message
None. Mikkei: the selling streak showed 31 days after testing the test items.

## Cause
Speed test → Add test products writes made-up sales on each of the last 30 days, so every day looked like a store day. The streak page also saves the best ever, so a made-up record would have stayed after removing the items.

## Fix
`src/streak.ts` leaves out sales of products marked `TEST_PRODUCT_MARK`. The record moved to a new setting, `streak_record`; the old `streak_best` is ignored.

⚠ Not tested on the phone yet. The test items' sales still count in reports until they're removed.

## Lesson
Test data must be marked, and every place that adds things up has to know about the mark.
