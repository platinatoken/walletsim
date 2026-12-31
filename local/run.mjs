/**
 * Starts an embedded Postgres that lives under ./data and then runs the app.
 *
 * No installer, no Windows service, no system-wide database: everything sits in
 * this folder and stops when you close the window.
 */
import EmbeddedPostgres from "embedded-postgres";
import { spawn } from "child_process";
import fs from "fs";
import path from "path";

// Load .env so the token and admin password reach the server process.
for (const f of [".env.local", ".env"]) {
  if (!fs.existsSync(f)) continue;
  for (const line of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    if (!(k in process.env)) process.env[k] = t.slice(i + 1).trim();
  }
}

const PORT = 54329;
const DIR = path.resolve("data/pg");

fs.mkdirSync(path.dirname(DIR), { recursive: true });

const pg = new EmbeddedPostgres({
  databaseDir: DIR,
  user: "walletsim",
  password: "walletsim",
  port: PORT,
  persistent: true,
});

let started = false;
try {
  if (!fs.existsSync(path.join(DIR, "PG_VERSION"))) {
    console.log("creating database (first run)...");
    await pg.initialise();
    await pg.start();
    await pg.createDatabase("walletsim");
  } else {
    console.log("starting database...");
    await pg.start();
  }
  started = true;
} catch (e) {
  // A database that is already running is not a failure.
  const msg = String(e?.message || e);
  if (!/already|in use|lock/i.test(msg)) {
    console.error("database failed to start:", msg.slice(0, 200));
    process.exit(1);
  }
  console.log("database already running.");
}

const env = {
  ...process.env,
  DATABASE_URL: `postgres://walletsim:walletsim@127.0.0.1:${PORT}/walletsim`,
};

const app = spawn(process.execPath, [
  path.resolve("node_modules/tsx/dist/cli.mjs"),
  path.resolve("local/server/index.ts"),
], {
  stdio: "inherit",
  env: { ...env, TSX_TSCONFIG_PATH: path.resolve("local/tsconfig.json") },
});

async function shutdown() {
  console.log("\nshutting down...");
  app.kill();
  if (started) await pg.stop().catch(() => {});
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
app.on("exit", shutdown);
