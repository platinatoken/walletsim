/**
 * Stamps the service worker cache name with the commit sha.
 *
 * Without this, a phone keeps the previous build's cache forever and shows a
 * stale (once broken) page. Runs after the rebase so paths already match.
 */
import fs from "fs";
import path from "path";
import { execSync } from "child_process";

const target = path.resolve("dist", "public", "sw.js");
if (!fs.existsSync(target)) process.exit(0);

let stamp = Date.now().toString(36);
try {
  stamp = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
} catch {
  /* not a repo, fall back to timestamp */
}

const text = fs
  .readFileSync(target, "utf8")
  .replace(/const CACHE_NAME = ['"][^'"]*['"];/, `const CACHE_NAME = 'walletsim-${stamp}';`);

fs.writeFileSync(target, text, "utf8");
console.log(`stamped service worker cache: ${stamp}`);
