/**
 * Zero-dependency local sync server for Design Control Dock v3.
 * Run: node sync-server.mjs
 * - Serves static files on http://127.0.0.1:4321 with CORS + Private Network Access headers
 * - GET /api/tokens -> returns tokens.json
 * - POST /api/sync -> isolates local project sync (fromServer:true) from external captures/
 */
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CAPTURES_DIR = path.join(__dirname, "captures");
const PORT = Number(process.env.DOCK_PORT || 4321);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".zip": "application/zip",
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Private-Network": "true",
};

const tokensToCss = (tokens) => {
  const lines = [":root {"];
  for (const [key, meta] of Object.entries(tokens)) {
    const val = meta.unit ? `${meta.value}${meta.unit}` : meta.value;
    lines.push(`  ${key}: ${val};`);
  }
  lines.push("}", "");
  return lines.join("\n");
};

const isInsideDir = (baseDir, targetPath) => {
  const rel = path.relative(baseDir, targetPath);
  return Boolean(rel && rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel));
};

const sanitizeHost = (sourceUrl) => {
  try {
    const u = new URL(sourceUrl);
    const rawHost = u.port ? `${u.hostname}-${u.port}` : u.hostname;
    const cleaned = rawHost
      .toLowerCase()
      .replace(/[^a-z0-9.-]/g, "-")
      .replace(/\.+/g, ".")
      .replace(/^[.-]+|[.-]+$/g, "")
      .slice(0, 64);
    return cleaned || "site";
  } catch {
    return "site";
  }
};

const sendJson = (res, status, data) => {
  res.writeHead(status, {
    ...CORS_HEADERS,
    "Content-Type": "application/json; charset=utf-8",
  });
  res.end(JSON.stringify(data));
};

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, CORS_HEADERS);
    return res.end();
  }

  const rawUrl = (req.url || "/").split("?")[0];
  let urlPath;
  try {
    urlPath = decodeURIComponent(rawUrl);
  } catch {
    res.writeHead(400, CORS_HEADERS);
    return res.end("Bad Request");
  }
  if (urlPath.includes("\0")) {
    res.writeHead(400, CORS_HEADERS);
    return res.end("Bad Request");
  }

  if (req.method === "GET" && urlPath === "/api/tokens") {
    try {
      const raw = await fs.readFile(path.join(__dirname, "tokens.json"), "utf8");
      return sendJson(res, 200, JSON.parse(raw));
    } catch {
      return sendJson(res, 404, { error: "tokens.json not found" });
    }
  }

  if (req.method === "POST" && urlPath === "/api/sync") {
    let body = "";
    for await (const chunk of req) body += chunk;
    try {
      const payload = JSON.parse(body);
      const written = [];

      if (payload.fromServer === true) {
        if (payload.tokens) {
          await fs.writeFile(
            path.join(__dirname, "tokens.json"),
            JSON.stringify(payload.tokens, null, 2) + "\n",
            "utf8"
          );
          await fs.writeFile(
            path.join(__dirname, "tokens.css"),
            tokensToCss(payload.tokens),
            "utf8"
          );
          written.push("tokens.json", "tokens.css");
        }
        const overridesPath = path.join(__dirname, "overrides.css");
        const elementCss = (payload.elementCss || "").trim();
        await fs.writeFile(
          overridesPath,
          elementCss ? elementCss + "\n" : "/* No element overrides */\n",
          "utf8"
        );
        written.push("overrides.css");

        if (payload.handoff) {
          await fs.writeFile(
            path.join(__dirname, "handoff.md"),
            payload.handoff + "\n",
            "utf8"
          );
          written.push("handoff.md");
        }
      } else {
        // External site / other local port -> isolated captures/<host>-*
        const hostSlug = sanitizeHost(payload.sourceUrl);
        await fs.mkdir(CAPTURES_DIR, { recursive: true });
        const handoffOut = path.resolve(CAPTURES_DIR, `${hostSlug}-handoff.md`);
        const patchOut = path.resolve(CAPTURES_DIR, `${hostSlug}-patch.css`);
        if (!isInsideDir(CAPTURES_DIR, handoffOut) || !isInsideDir(CAPTURES_DIR, patchOut)) {
          return sendJson(res, 403, { error: "Invalid capture path" });
        }
        if (payload.handoff) {
          await fs.writeFile(handoffOut, payload.handoff + "\n", "utf8");
          written.push(`captures/${hostSlug}-handoff.md`);
        }
        if (payload.cssPatch) {
          await fs.writeFile(patchOut, payload.cssPatch + "\n", "utf8");
          written.push(`captures/${hostSlug}-patch.css`);
        }
      }

      return sendJson(res, 200, { ok: true, written });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Static file serving with strict traversal check
  const safeRel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(__dirname, safeRel);
  if (!isInsideDir(__dirname, filePath)) {
    res.writeHead(403, CORS_HEADERS);
    return res.end("Forbidden");
  }

  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) {
      res.writeHead(404, CORS_HEADERS);
      return res.end("Not found");
    }
    const data = await fs.readFile(filePath);
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      ...CORS_HEADERS,
      "Content-Type": MIME[ext] || "application/octet-stream",
    });
    res.end(data);
  } catch {
    res.writeHead(404, CORS_HEADERS);
    res.end("Not found");
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Design Control Dock v3 running at http://127.0.0.1:${PORT}`);
});
