/**
 * Writes the runtime config the static build reads.
 *
 * Everything here is PUBLIC by nature — it ships in the bundle, so only put
 * values in that are safe for anyone to read (bot token included).
 *
 * Usage: TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=... node scripts/write-config.mjs
 * In GitHub Actions these come from repo secrets.
 */
import fs from "fs";
import path from "path";

// Load .env for local builds; hosts/CI inject the same names directly.
if (fs.existsSync(".env")) {
  for (const line of fs.readFileSync(".env", "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const value = trimmed.slice(eq + 1).trim();
    if (!(key in process.env)) process.env[key] = value;
  }
}

const target = path.resolve("dist", "public", "config.js");

const config = {
  // LOCAL=1 builds for the local server: no token, no bridge, server validates.
  bridgeUrl: process.env.LOCAL ? "" : process.env.BRIDGE_URL || "",
  telegramBotToken:
    process.env.LOCAL || process.env.BRIDGE_URL ? "" : process.env.TELEGRAM_BOT_TOKEN || "",
  telegramChatId:
    process.env.LOCAL || process.env.BRIDGE_URL ? "" : process.env.TELEGRAM_CHAT_ID || "",
  siteName: process.env.SITE_NAME || "WalletSim",
  coingeckoApiKey: process.env.COINGECKO_API_KEY || "",
};

fs.writeFileSync(
  target,
  `window.__WALLETSIM_CONFIG__ = ${JSON.stringify(config)};\n`,
  "utf8",
);

const state = config.bridgeUrl
  ? `bridge ${config.bridgeUrl}`
  : config.telegramBotToken && config.telegramChatId
    ? "token in bundle"
    : "MISSING TOKEN/CHAT ID";
console.log(`wrote ${target} (telegram: ${state})`);
