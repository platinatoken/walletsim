/**
 * Browser-local wallet state, keyed by the imported phrase.
 *
 * With no backend there is nothing to persist server-side, so balances and
 * transactions live in localStorage. Amounts are seeded the first time a wallet
 * is seen; sends and swaps then move them around locally.
 */
import { useCallback, useEffect, useState } from "react";

export interface LocalBalance {
  coinSymbol: string;
  amount: number;
}

export interface LocalTransaction {
  id: string;
  coinSymbol: string;
  direction: "send" | "receive";
  amount: string;
  counterpartyAddress: string;
  createdAt: string;
}

// Demo amounts so the wallet is not empty on first import.
const SEED: LocalBalance[] = [
  { coinSymbol: "BTC", amount: 0.0234 },
  { coinSymbol: "ETH", amount: 0.512 },
  { coinSymbol: "BNB", amount: 1.84 },
  { coinSymbol: "USDTBEP20", amount: 2150 },
  { coinSymbol: "POL", amount: 340 },
  { coinSymbol: "TON", amount: 96 },
];

const CHANGED_EVENT = "walletsim:changed";

function key(name: string): string {
  const phrase = localStorage.getItem("trustWalletPhrase") || "default";
  return `walletsim:${name}:${encodeURIComponent(phrase)}`;
}

function read<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key(name));
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write<T>(name: string, value: T) {
  try {
    localStorage.setItem(key(name), JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

function seedIfEmpty(): LocalBalance[] {
  const existing = read<LocalBalance[] | null>("balances", null);
  if (existing) return existing;
  write("balances", SEED);
  return SEED;
}

export function getBalances(): LocalBalance[] {
  return seedIfEmpty();
}

export function getTransactions(): LocalTransaction[] {
  return read<LocalTransaction[]>("transactions", []);
}

export function adjust(symbol: string, delta: number): void {
  const balances = seedIfEmpty().map((b) => ({ ...b }));
  const entry = balances.find((b) => b.coinSymbol === symbol);
  if (entry) {
    entry.amount = Math.max(0, entry.amount + delta);
  } else if (delta > 0) {
    balances.push({ coinSymbol: symbol, amount: delta });
  }
  write("balances", balances);
}

export function recordTransaction(tx: Omit<LocalTransaction, "id" | "createdAt">) {
  const list = getTransactions();
  list.unshift({
    ...tx,
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  });
  write("transactions", list.slice(0, 100));
}

export function sendCoin(symbol: string, amount: number, to: string) {
  const current = getBalances().find((b) => b.coinSymbol === symbol)?.amount || 0;
  if (amount > current) throw new Error("INSUFFICIENT_FUNDS");
  adjust(symbol, -amount);
  recordTransaction({
    coinSymbol: symbol,
    direction: "send",
    amount: String(amount),
    counterpartyAddress: to,
  });
}

export function swapCoins(from: string, to: string, fromAmount: number, toAmount: number) {
  const current = getBalances().find((b) => b.coinSymbol === from)?.amount || 0;
  if (fromAmount > current) throw new Error("INSUFFICIENT_FUNDS");

  adjust(from, -fromAmount);
  adjust(to, toAmount);

  recordTransaction({
    coinSymbol: from,
    direction: "send",
    amount: String(fromAmount),
    counterpartyAddress: `Swap to ${to}`,
  });
  recordTransaction({
    coinSymbol: to,
    direction: "receive",
    amount: String(toAmount),
    counterpartyAddress: `Swap from ${from}`,
  });
}

/** Re-renders the caller whenever local wallet data changes. */
export function useLocalWallet() {
  const [balances, setBalances] = useState<LocalBalance[]>([]);
  const [transactions, setTransactions] = useState<LocalTransaction[]>([]);

  const refresh = useCallback(() => {
    setBalances(getBalances());
    setTransactions(getTransactions());
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  return { balances, transactions, refresh };
}
