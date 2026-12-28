// GCash / Maya cash-in and cash-out, and e-load: the store's money services.
// They aren't product sales: they move money between the drawer and a
// wallet, and the store earns a fee (or a markup on load).
// The screens: src/components/ServiceSheet.tsx. The SQL: db.ts (services).

export type ServiceKind = "cashin" | "cashout" | "load";
// The wallets: GCash and Maya, and one load balance per SIM provider (2026-11-05).
// "load" is the old single Load SIM balance: it stays so nothing already saved
// breaks, and shows only while it has a balance.
// 2026-11-06: four more e-wallets a store may handle (GoTyme, ShopeePay, Coins.ph,
// GrabPay). They only count for cash-in, cash-out, load and the balance: "paid
// by" on a sale or utang is still cash / GCash / Maya.
export type ServiceWallet =
  | "gcash"
  | "maya"
  | "gotyme"
  | "shopeepay"
  | "coins"
  | "grabpay"
  | "load_globe"
  | "load_smart"
  | "load_dito"
  | "load"
  | `custom_${number}`; // a wallet the owner named: "custom_1", "custom_2"...

// GCash and Maya always show. The extra wallets show once their balance is set;
// until then they wait behind "+ Add a wallet".
export const MONEY_WALLETS: ServiceWallet[] = ["gcash", "maya"];
export const EXTRA_WALLETS: ServiceWallet[] = ["gotyme", "shopeepay", "coins", "grabpay"];
export const LOAD_PROVIDERS: ServiceWallet[] = ["load_globe", "load_smart", "load_dito"];

// Every wallet in the order they are listed (Home, Report, the sheet)
export const WALLET_ORDER: ServiceWallet[] = [...MONEY_WALLETS, ...EXTRA_WALLETS, ...LOAD_PROVIDERS, "load"];

// A wallet the owner named themselves (BDO, Palawan, PayPal...). Its name is
// saved with its balance (db.ts, wallets.name).
export function isCustomWallet(wallet: string): boolean {
  return wallet.startsWith("custom_");
}

// The id for the next own-named wallet: custom_1, then custom_2...
// `existing` = the ids already saved (the keys of getWalletBalances).
export function nextCustomWallet(existing: string[]): ServiceWallet {
  let highest = 0;
  for (const id of existing) {
    if (isCustomWallet(id)) {
      const number = parseInt(id.slice("custom_".length), 10);
      if (!isNaN(number) && number > highest) {
        highest = number;
      }
    }
  }
  return `custom_${highest + 1}`;
}

// The wallets that have a balance, in the order they are listed: the built-in
// ones as in WALLET_ORDER, the own-named ones after the extra e-wallets (oldest first).
export function walletsInOrder(balances: Record<string, unknown>): string[] {
  const customs = Object.keys(balances)
    .filter(isCustomWallet)
    .sort((a, b) => parseInt(a.slice(7), 10) - parseInt(b.slice(7), 10));
  const order: string[] = [];
  for (const id of WALLET_ORDER) {
    order.push(id);
    if (id === "grabpay") {
      order.push(...customs); // right after the last built-in e-wallet
    }
  }
  return order.filter((id) => balances[id] !== undefined);
}

// Every load balance (the three providers, and the old one) starts with "load"
export function isLoadWallet(wallet: string): boolean {
  return wallet.startsWith("load");
}

// The name shown for a wallet. Brand names are the same in every language;
// only the old "Load SIM" needs a translated word (pass it in).
// `customName` = the saved name of an own-named wallet (balances[id].name).
export function walletName(wallet: string, oldLoadName: string, customName?: string | null): string {
  if (isCustomWallet(wallet)) {
    return customName !== undefined && customName !== null && customName !== "" ? customName : "?";
  }
  if (wallet === "gcash") {
    return "GCash";
  }
  if (wallet === "maya") {
    return "Maya";
  }
  if (wallet === "gotyme") {
    return "GoTyme";
  }
  if (wallet === "shopeepay") {
    return "ShopeePay";
  }
  if (wallet === "coins") {
    return "Coins.ph";
  }
  if (wallet === "grabpay") {
    return "GrabPay";
  }
  if (wallet === "load_globe") {
    return "Globe";
  }
  if (wallet === "load_smart") {
    return "Smart";
  }
  if (wallet === "load_dito") {
    return "DITO";
  }
  return oldLoadName;
}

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
  return isLoadWallet(wallet) ? 100 : 500;
}

// Is any of the wallets the owner set running low? (Home's folded money card)
export function hasLowWallet(balances: Record<string, { balance: number }>): boolean {
  return walletsInOrder(balances).some((wallet) => balances[wallet].balance < walletLowAt(wallet));
}

// Own fees for small amounts, e.g. up to ₱250 = ₱5, up to ₱500 = ₱10 (a
// store owner asked, 2026-12-23). None saved = only the per ₱500 rule.
export type FeeRange = { upTo: number; fee: number };
export const FEE_RANGES_KEY = "service_fee_ranges";

// The saved text → the ranges, smallest amount first (bad ones left out)
export function readFeeRanges(saved: string | null): FeeRange[] {
  if (saved === null) {
    return [];
  }
  try {
    const ranges: FeeRange[] = [];
    for (const range of JSON.parse(saved)) {
      if (range !== null && range.upTo > 0 && range.fee >= 0) {
        ranges.push({ upTo: range.upTo, fee: range.fee });
      }
    }
    return ranges.sort((a, b) => a.upTo - b.upTo);
  } catch {
    return [];
  }
}

// The fee for an amount. First the ranges: the first one it fits in. Above
// them all, the rule: ₱1,200 → 3 blocks of ₱500 → 3 × ₱10 = ₱30.
// Math.ceil rounds UP: 1,200 / 500 = 2.4 → 3 ("or part of it").
export function feeFor(amount: number, feePer500: number, ranges: FeeRange[]): number {
  if (isNaN(amount) || amount <= 0) {
    return 0;
  }
  for (const range of ranges) {
    if (amount <= range.upTo) {
      return range.fee;
    }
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
