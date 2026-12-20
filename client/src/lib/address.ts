/**
 * Derives a stable demo receive address from the imported phrase.
 *
 * No backend and no crypto libraries: the phrase is hashed with SHA-256 and the
 * digest is formatted to look like the address shape for that chain (40 hex
 * chars for EVM-style, base58-ish for Bitcoin-like). Deterministic, so the same
 * phrase always shows the same address.
 */
import { useEffect, useState } from "react";

const EVM_COINS = new Set([
  "eth",
  "bnb",
  "bnbsc",
  "usdt-bep20",
  "usdt-polygon",
  "usdc-bep20",
  "pol",
  "alpha",
]);

const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

async function digest(phrase: string, salt: string): Promise<number[]> {
  const bytes = new TextEncoder().encode(`${salt}:${phrase}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash));
}

function toHex(bytes: number[], length: number): string {
  let out = "";
  let i = 0;
  while (out.length < length) {
    out += bytes[i % bytes.length].toString(16).padStart(2, "0");
    i += 1;
  }
  return out.slice(0, length);
}

function toBase58(bytes: number[], length: number): string {
  let out = "";
  let i = 0;
  while (out.length < length) {
    out += BASE58[bytes[i % bytes.length] % BASE58.length];
    i += 1;
  }
  return out;
}

export function usePhraseAddress(coinId: string) {
  const [address, setAddress] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    const phrase = localStorage.getItem("trustWalletPhrase");

    const run = async () => {
      if (!phrase) {
        if (!cancelled) setAddress("");
        return;
      }

      const bytes = await digest(phrase, coinId);

      let next = "";
      if (coinId === "btc") next = `bc1q${toHex(bytes, 38)}`;
      else if (coinId === "pi") next = `G${toBase58(bytes, 55)}`;
      else if (EVM_COINS.has(coinId)) next = `0x${toHex(bytes, 40)}`;
      else next = toBase58(bytes, 34);

      if (!cancelled) setAddress(next);
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [coinId]);

  return { address };
}
