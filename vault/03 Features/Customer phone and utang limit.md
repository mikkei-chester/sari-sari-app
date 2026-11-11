---
status: done
version: 1.2
---
# Customer phone and utang limit

Ideas #11 + #12 from [[Future features]]. On a customer's screen, a row under the buttons: "📞 0917… · 🛡 Limit ₱500 · Edit ›" → a sheet to type both.
- **Phone:** 💬 on the Utang list and "Share statement" open **SMS to that number** with the text ready (`Linking.openURL("sms:…?body=…")`). No number → the share menu like before.
- **Limit:** adding utang (typed, picked products, or a Sell basket "Put on utang") that would go over it asks "Over the utang limit: X would owe ₱620. Their limit is ₱500." → Add anyway / Cancel. The limit text turns red when they're already over.

Code: migration v11 `customers.phone`, `customers.utang_limit` (db.ts); `updateCustomerDetails`; `isOverLimit` + `smsLink` in `src/utang.ts`; `askYesNo` in `src/confirm.ts` ([[Promise around a callback]]).

## Done when
- [x] Phone + limit saved per customer
- [x] SMS straight to the number when saved
- [x] Warning before going over the limit (customer screen + Sell)
- [x] Tested on the phone (SMS opens with the text) (tested 2026-11-12)
