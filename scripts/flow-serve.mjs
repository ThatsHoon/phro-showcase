import { createServer } from "node:http";
import { readFile } from "node:fs";
import { extname, resolve, sep } from "node:path";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf",
};

export const MOUNT = "/@flow/";

export function resolveRequest(root, flowDir, url) {
  let u;
  try { u = decodeURIComponent(url.split("?")[0].split("#")[0]); } catch { return { status: 400 }; }
  if (u.includes("\0")) return { status: 400 };
  const [base, rest] = u.startsWith(MOUNT) ? [flowDir, u.slice(MOUNT.length)] : [root, u];
  const path = resolve(base, `.${sep}${rest.replace(/^\/+/, "")}`);
  if (path !== base && !path.startsWith(base + sep)) return { status: 403 };
  return { path };
}

export function serve(root, flowDir) {
  return new Promise((ok) => {
    const server = createServer((req, res) => {
      const send = (code, body) => { res.writeHead(code, { "Content-Type": "text/plain" }); res.end(body); };
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(req.headers.host ?? "")) return send(403, "bad host");
      const found = resolveRequest(resolve(root), resolve(flowDir), req.url);
      if (found.status) return send(found.status, found.status === 403 ? "outside root" : "bad request");
      readFile(found.path, (err, data) => {
        if (err) return send(404, "not found");
        res.writeHead(200, { "Content-Type": TYPES[extname(found.path).toLowerCase()] ?? "application/octet-stream", "Cache-Control": "no-store" });
        res.end(data);
      });
    });
    server.listen(0, "127.0.0.1", () => ok({ server, port: server.address().port }));
  });
}
