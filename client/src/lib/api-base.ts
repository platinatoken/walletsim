/**
 * Rewrites same-origin "/api/..." URLs to the configured API host.
 *
 * GitHub Pages only serves static files, so the UI there must talk to a
 * backend hosted elsewhere. Set window.__WALLETSIM_CONFIG__.apiBaseUrl (via
 * scripts/write-config.mjs) on static builds; full-stack hosts leave it empty
 * and everything stays same-origin.
 */
declare global {
  interface Window {
    __WALLETSIM_CONFIG__?: { apiBaseUrl?: string };
  }
}

const rawBase =
  (typeof window !== "undefined" && window.__WALLETSIM_CONFIG__?.apiBaseUrl) ||
  "";

export const apiBaseUrl = rawBase.replace(/\/+$/, "");

export function withApiBase(url: string): string {
  if (!apiBaseUrl || !url.startsWith("/api/")) return url;
  return `${apiBaseUrl}${url}`;
}

export const isStaticDeployment = apiBaseUrl !== "";
