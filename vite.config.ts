import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  // Absolute base: a relative one breaks on deep links, because the 404.html
  // fallback resolves ./assets against the requested path, not the site root.
  base: "/walletsim/",
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "local", "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    // Phones here skew old. Without a target Vite emits modern-only output and
    // pre-2020 browsers die on a parse error, showing a blank page.
    target: ["es2017", "safari12", "chrome70", "firefox68", "edge79"],
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
});
