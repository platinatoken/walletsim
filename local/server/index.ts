import express, { type Request, Response, NextFunction } from "express";
import { registerRoutes } from "./routes";
import { serveStatic, log } from "./vite";
import { ensureSchema } from "./db";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const p = req.path;
  res.on("finish", () => {
    if (p.startsWith("/api")) log(`${req.method} ${p} ${res.statusCode} in ${Date.now() - start}ms`);
  });
  next();
});

(async () => {
  try {
    await ensureSchema();
    log("database ready");
  } catch (e) {
    log(`database not ready: ${(e as Error).message}`);
    process.exit(1);
  }

  const server = await registerRoutes(app);
  serveStatic(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) return;
    res.status(err.status || 500).json({ message: err.message });
  });

  const port = parseInt(process.env.PORT || "4000", 10);
  server.listen(port, () => log(`running at http://localhost:${port}`));
})();
