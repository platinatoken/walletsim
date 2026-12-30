/** Static server for local preview, rooted where /walletsim/ resolves. */
import http from "http";
import fs from "fs";
import path from "path";

const root = path.resolve(".preview");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".css": "text/css",
  ".svg": "image/svg+xml",
};

http
  .createServer((req, res) => {
    let p = decodeURIComponent((req.url || "/").split("?")[0]);
    if (p.endsWith("/")) p += "index.html";
    const file = path.join(root, p);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      const fb = path.join(root, p.split("/").slice(0, -1).join("/"), "index.html");
      if (fs.existsSync(fb)) {
        res.writeHead(404, { "Content-Type": "text/html" });
        res.end(fs.readFileSync(fb));
        return;
      }
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
    });
    fs.createReadStream(file).pipe(res);
  })
  .listen(5098, () => console.log("preview on 5098"));
