---
status: open
date: 2026-12-18
---
# Expiry date hides the year

## Error message
No error. A date picked in **last** year (Dec 18, 2025) shows as "Thu, Dec 18" on the Restock sheet,
the product screen and the Pull out row, so it reads like today (Dec 18, 2026).

## Cause
Not checked in the code yet: the date is shown without its year.

## Fix
Not fixed yet. Idea: add the year when it is not this year.

## Lesson
A date without a year is only safe inside the current year.

See [[Expiry dates]].
