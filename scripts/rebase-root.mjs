/**
 * Rewrites the base path after the custom domain goes live.
 *
 * GitHub Pages serves a project repo from /walletsim/, but a custom domain
 * serves from / where /walletsim/ does not exist. Main runs on the github.io
 * URL; the domain branch patches the built files back to root.
 */
import fs from "fs";
import path from "path";

const root = path.resolve("dist", "public");

function patch(file, pairs) {
  if (!fs.existsSync(file)) return;
  let text = fs.readFileSync(file, "utf8");
  for (const [from, to] of pairs) text = text.split(from).join(to);
  fs.writeFileSync(file, text, "utf8");
}

patch(path.join(root, "index.html"), [["/walletsim/", "/"]]);
patch(path.join(root, "sw.js"), [["/walletsim/", "/"]]);
patch(path.join(root, "manifest.json"), [["/walletsim/", "/"]]);

const assets = path.join(root, "assets");
if (fs.existsSync(assets)) {
  for (const name of fs.readdirSync(assets)) {
    if (name.endsWith(".js") || name.endsWith(".css")) {
      patch(path.join(assets, name), [
        ["/walletsim/assets/", "/assets/"],
        // Router base constant in the bundle.
        ['ROUTER_BASE="/walletsim"', 'ROUTER_BASE="/"'],
        ['"/walletsim"', '"/"'],
      ]);
    }
  }
}

console.log("rebased build to site root for custom domain");
