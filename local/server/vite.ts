import express, { type Express } from "express";
import fs from "fs";
import path from "path";

export function log(message: string) {
  const t = new Date().toLocaleTimeString("en-US", { hour12: false });
  console.log(`${t} [local] ${message}`);
}

export function serveStatic(app: Express) {
  const distPath = path.resolve("dist/public");

  if (!fs.existsSync(distPath)) {
    throw new Error("No build found. Run: npm run build");
  }

  // The build targets a /walletsim/ subpath; strip that prefix when serving at root.
  app.use((req, _res, next) => {
    if (req.url.startsWith("/walletsim/")) req.url = req.url.slice("/walletsim".length);
    next();
  });

  app.use(express.static(distPath));
  app.use("*", (_req, res) => res.sendFile(path.resolve(distPath, "index.html")));
}
