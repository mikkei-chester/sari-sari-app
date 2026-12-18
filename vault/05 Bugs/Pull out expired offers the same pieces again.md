---
status: open
date: 2026-12-18
---
# Pull out expired offers the same pieces again

## Error message
No error. After "Pull out expired" → "Take off stock" (6 pieces), the product screen still says
"Expired Thu, Dec 18 · 6 may still be on the shelf" and offers to pull out 6 again.
A second tap would take 6 good pieces off the stock and count them as a loss.

Seen on Sarry Dev: 9 older pieces, then a restock of 6 with a date already past. Stock 15 → 9, same offer.

## Cause
`nextToExpire` in `src/expiry.ts` works out the shelf from the stock number and the restocks only:
the stock is made of the newest deliveries. It never looks at `pull_outs`. When the expired pieces
are in the newest delivery and other pieces are left, that delivery still "has" its pieces.
The bell and the Expiring soon widget use the same function (from the code, not seen on the phone).

## Fix
Not fixed yet. Idea: save which date was pulled (new `expires_on` column on `pull_outs`, needs a
migration) and take those pieces off that date's deliveries before guessing the shelf.

## Lesson
When stock can leave in a new way, check every place that works things out from the stock number.

See [[Expiry dates]].
