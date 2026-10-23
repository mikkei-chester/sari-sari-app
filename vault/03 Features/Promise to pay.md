---
status: done
version: 1.4
---
# Promise to pay

Idea #10 from [[Future features]], picked for 1.4. "Babayaran sa Biyernes."
- Customer screen (while they owe): a row "📅 Set a promise-to-pay date" / "Promised Fri, Oct 25 · sahod" / "Promised to pay TODAY" / "Promise missed · Thu, Oct 24" (red) → a sheet: quick chips **Tomorrow · Friday · The 15th · The 30th · Next week**, −1 / +1 day, a note ("sahod day"), Save / Remove.
- Utang list: "📅 Promised Fri, Oct 25" under the name (purple; red when missed).
- 🔔 Alerts: "N promised to pay" when a promise is today or has passed and they still owe.
- Paying it all clears the promise.
- DB v13: `customers.promise_date` (local "YYYY-MM-DD"), `customers.promise_note`; `setCustomerPromise`. Helpers in `src/promise.ts` (choices, status, label). No date-picker library (chips + ±1 day instead).

## Done when
- [x] Built, released in 1.4.0
- [ ] Phone: set Friday + note → row + list show it; set yesterday (−1) → red + 🔔 alert; pay all → promise gone
