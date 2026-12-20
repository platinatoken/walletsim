/**
 * Live USD prices from CoinGecko's free public API.
 *
 * CoinGecko needs no key for simple price lookups, so prices still work now
 * that there is no backend. If a key is present in the build config it is sent
 * as the demo key header, which lifts rate limits a little.
 *
 * Every coin the simulator shows maps to a CoinGecko id; the private market
 * coins (Pi, Bee, Starcoin, Alpha, Btcs) have no listing there, so they are
 * pinned to the previous fixed values.
 */
import { useEffect, useState } from "react";

type PriceConfig = { coingeckoApiKey?: string };

export interface CryptoPrice {
  price: number;
  change24h: number;
}

export type CryptoPrices = Record<string, CryptoPrice>;

const COINGECKO_IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  BNB: "binancecoin",
  BNBSC: "binancecoin",
  USDT: "tether",
  USDTBEP20: "tether",
  USDTPOLYGON: "tether",
  USDC: "usd-coin",
  USDCBEP20: "usd-coin",
  POL: "matic-network",
  TON: "the-open-network",
};

// No public listing, so these keep their previous fixed quotes.
const FALLBACK: CryptoPrices = {
  PI: { price: 0.6, change24h: 0 },
  BEE: { price: 0.46, change24h: 0 },
  STARCOIN: { price: 0.4, change24h: 0 },
  ALPHA: { price: 0.3, change24h: 0 },
  BTCS: { price: 0.35, change24h: 0 },
};

const REFRESH_MS = 60_000;

function buildPrices(data: Record<string, any>): CryptoPrices {
  const prices: CryptoPrices = { ...FALLBACK };

  for (const [symbol, id] of Object.entries(COINGECKO_IDS)) {
    const entry = data[id];
    if (!entry || typeof entry.usd !== "number") continue;
    prices[symbol] = {
      price: entry.usd,
      change24h: entry.usd_24h_change ?? 0,
    };
  }

  return prices;
}

export function useCryptoPrices() {
  const [prices, setPrices] = useState<CryptoPrices>(FALLBACK);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const ids = Array.from(new Set(Object.values(COINGECKO_IDS))).join(",");

    const load = async () => {
      const cfg: PriceConfig =
        (window as any).__WALLETSIM_CONFIG__ || {};
      const headers: Record<string, string> = {};
      if (cfg.coingeckoApiKey) headers["x-cg-demo-api-key"] = cfg.coingeckoApiKey;

      try {
        const res = await fetch(
          `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`,
          { headers },
        );
        if (!res.ok) throw new Error(String(res.status));
        const data = await res.json();
        if (!cancelled) setPrices(buildPrices(data));
      } catch {
        // Keep whatever is on screen; the fixed quotes still render.
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    const timer = setInterval(load, REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return { prices, isLoading };
}
