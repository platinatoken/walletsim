/**
 * Local Telegram bridge.
 *
 * Keeps the bot token on this machine instead of shipping it in the bundle.
 * The static site posts here; this forwards to Telegram.
 *
 * Start with `npm run bridge` (or start-bridge.cmd). Binds to the LAN so
 * phones on the same Wi-Fi can use it too.
 */
import http from "http";
import fs from "fs";
import os from "os";

// ---- config -----------------------------------------------------------------
const PORT = Number(process.env.BRIDGE_PORT || 8787);
const ALLOWED_ORIGIN = (process.env.BRIDGE_ALLOW_ORIGIN || "*").trim();

const envFile = ".env";
const env = { ...process.env };
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    const k = t.slice(0, i).trim();
    if (!(k in env)) env[k] = t.slice(i + 1).trim();
  }
}

const TOKEN = env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = env.TELEGRAM_CHAT_ID;

if (!TOKEN || !CHAT_ID) {
  console.error("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID in .env");
  process.exit(1);
}

// ---- tiny limiter: one send per 1.2s, queued not dropped --------------------
const queue = [];
let sending = false;

async function pump() {
  if (sending) return;
  const job = queue.shift();
  if (!job) return;

  sending = true;
  try {
    const res = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: CHAT_ID,
        text: job.text,
        parse_mode: "HTML",
        disable_web_page_preview: true,
      }),
    });

    // 429 carries retry_after; requeue once and wait it out.
    if (res.status === 429) {
      const body = await res.json().catch(() => ({}));
      const wait = (body?.parameters?.retry_after || 3) * 1000;
      console.log(`429, retrying in ${wait}ms`);
      queue.unshift(job);
      await new Promise((r) => setTimeout(r, wait));
    } else if (!res.ok) {
      console.error(`send failed ${res.status}: ${(await res.text()).slice(0, 160)}`);
    } else {
      console.log(`sent (${job.text.length} chars)`);
    }
  } catch (e) {
    console.error("send error:", e.message);
  } finally {
    sending = false;
    setTimeout(pump, 1200);
  }
}

// ---- server ------------------------------------------------------------------
function cors(res) {
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Vary", "Origin");
}

const server = http.createServer((req, res) => {
  cors(res);

  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return;
  }

  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, queued: queue.length }));
    return;
  }

  if (req.method !== "POST" || req.url !== "/send") {
    res.writeHead(404).end();
    return;
  }

  if (queue.length > 200) {
    res.writeHead(429, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: false, error: "Queue full" }));
    return;
  }

  let raw = "";
  req.on("data", (c) => {
    raw += c;
    if (raw.length > 20_000) req.destroy();
  });

  req.on("end", () => {
    try {
      const { text } = JSON.parse(raw || "{}");
      if (!text || typeof text !== "string") throw new Error("no text");
      queue.push({ text });
      void pump();
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
    } catch {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: false }));
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  const lan = Object.values(os.networkInterfaces())
    .flat()
    .filter((n) => n && n.family === "IPv4" && !n.internal)
    .map((n) => n.address);

  console.log(`bridge listening on ${PORT}`);
  console.log(`  this PC:  http://localhost:${PORT}/health`);
  for (const ip of lan) console.log(`  LAN:      http://${ip}:${PORT}/health`);
});
