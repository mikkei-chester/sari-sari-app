// GCash / Maya cash-in and cash-out, and e-load: the store's money services.
// They aren't product sales: they move money between the drawer and a
// wallet, and the store earns a fee (or a markup on load).
// The screens: src/components/ServiceSheet.tsx. The SQL: db.ts (services).

export type ServiceKind = "cashin" | "cashout" | "load";
export type ServiceWallet = "gcash" | "maya" | "load";

// The fee rule: this much for every ₱500 or part of it (₱500 = ₱10,
// ₱1,200 = ₱30). Mikkei's store charges per ₱500 (2026-11-03).
export const DEFAULT_FEE_PER_500 = 10;

// Settings keys (saved in the settings table)
export const FEE_RULE_KEY = "service_fee_per500";
export const LOAD_MARKUP_KEY = "load_markup"; // the last markup typed for load
export const LOAD_WALLET_KEY = "load_wallet"; // where load came from last time (gcash / maya / load)

// Below this a wallet counts as low (a warning only): GCash / Maya ₱500, the
// load SIM ₱100
export function walletLowAt(wallet: string): number {
  return wallet === "load" ? 100 : 500;
}

// The fee for an amount: ₱1,200 → 3 blocks of ₱500 → 3 × ₱10 = ₱30.
// Math.ceil rounds UP: 1,200 / 500 = 2.4 → 3 ("or part of it").
export function feeFor(amount: number, feePer500: number): number {
  if (isNaN(amount) || amount <= 0) {
    return 0;
  }
  return Math.ceil(amount / 500) * feePer500;
}

// How a service moves the money. The fee is paid in cash:
//   cash-in:  the customer gives amount + fee   → drawer +, wallet − amount
//   cash-out: they get amount − fee in cash     → drawer −, wallet + amount
//   load:     they pay the load + your markup   → drawer +, the wallet it came
//             from (GCash, Maya or the load SIM) − amount
export function moneyMoves(kind: ServiceKind, amount: number, fee: number): { drawer: number; wallet: number } {
  if (kind === "cashout") {
    return { drawer: -(amount - fee), wallet: amount };
  }
  return { drawer: amount + fee, wallet: -amount };
}
