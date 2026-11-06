---
status: doing
version: 1.2
---
# Change calculator (sukli)

Idea #1 from [[Future features]]. After a **cash** sale, the receipt asks "Customer gave": Sakto · ₱20 … ₱1k · Other. Tap one → **Sukli ₱37** + the bills/coins to give (₱20 ₱10 ₱5 ₱1 ₱1). Too little → **Kulang ₱13** in red. Look: [[Sukli look - chips row]].

Code: `src/components/ChangeCalculator.tsx` (`splitIntoBills` = greedy: biggest bill that fits, again and again). Used in `src/app/sell.tsx` (receipt, cash only).

## Done when
- [x] Receipt shows the chips for cash sales (only bills ≥ the total)
- [x] Sukli + which bills; Kulang when short; Other = type an amount
- [ ] Tested on the phone (light + dark)
- [x] Same box in Counter Mode (step 2): a "Sukli ›" pill on the green total (cash only) → a sheet with the calculator + Next customer

## Gap found (audit 2026-11-02)
- Home's tap-to-sell (no receipt) has no sukli helper. [[Sarry Audit 2026-11-02]].
