/**
 * Zero-dependency local sync server for Design Control Dock v4.
 * Run: npx design-control-dock (or node sync-server.mjs)
 * - Serves static files on http://127.0.0.1:4321 with CORS + Private Network Access headers
 * - GET /api/tokens -> returns tokens.json from active working directory
 * - POST /api/sync -> isolates local project sync (fromServer:true) from external captures/
 */
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PORT = Number(process.env.DOCK_PORT || 4321);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".zip": "application/zip",
  ".png": "image/png",
  ".svg": "image/svg+xml",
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

export function createSyncServer({ cwd = __dirname, packageDir = __dirname } = {}) {
  const targetCwd = path.resolve(cwd);
  const pkgDir = path.resolve(packageDir);
  const capturesDir = path.join(targetCwd, "captures");

  return http.createServer(async (req, res) => {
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
        const raw = await fs.readFile(path.join(targetCwd, "tokens.json"), "utf8");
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
              path.join(targetCwd, "tokens.json"),
              JSON.stringify(payload.tokens, null, 2) + "\n",
              "utf8"
            );
            await fs.writeFile(
              path.join(targetCwd, "tokens.css"),
              tokensToCss(payload.tokens),
              "utf8"
            );
            written.push("tokens.json", "tokens.css");
          }
          const overridesPath = path.join(targetCwd, "overrides.css");
          const elementCss = (payload.elementCss || "").trim();
          await fs.writeFile(
            overridesPath,
            elementCss ? elementCss + "\n" : "/* No element overrides */\n",
            "utf8"
          );
          written.push("overrides.css");

          if (payload.handoff) {
            await fs.writeFile(
              path.join(targetCwd, "handoff.md"),
              payload.handoff + "\n",
              "utf8"
            );
            written.push("handoff.md");
          }
        } else {
          // External site / other local port -> isolated captures/<host>-*
          const hostSlug = sanitizeHost(payload.sourceUrl);
          await fs.mkdir(capturesDir, { recursive: true });
          const handoffOut = path.resolve(capturesDir, `${hostSlug}-handoff.md`);
          const patchOut = path.resolve(capturesDir, `${hostSlug}-patch.css`);
          if (!isInsideDir(capturesDir, handoffOut) || !isInsideDir(capturesDir, patchOut)) {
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
    const cwdFilePath = path.resolve(targetCwd, safeRel);
    if (!isInsideDir(targetCwd, cwdFilePath)) {
      res.writeHead(403, CORS_HEADERS);
      return res.end("Forbidden");
    }

    const tryServe = async (candidate) => {
      const stat = await fs.stat(candidate);
      if (!stat.isFile()) return false;
      const data = await fs.readFile(candidate);
      const ext = path.extname(candidate).toLowerCase();
      res.writeHead(200, {
        ...CORS_HEADERS,
        "Content-Type": MIME[ext] || "application/octet-stream",
      });
      res.end(data);
      return true;
    };

    try {
      if (await tryServe(cwdFilePath)) return;
    } catch {}

    // Fallback to packaged dock.js / mesurer-bundle.js / demo shell when launched via CLI in an external project
    if (pkgDir !== targetCwd && (urlPath === "/dock.js" || urlPath === "/mesurer-bundle.js" || urlPath === "/" || urlPath === "/index.html" || urlPath === "/tokens.css")) {
      const pkgFilePath = path.resolve(pkgDir, safeRel);
      if (isInsideDir(pkgDir, pkgFilePath)) {
        try {
          if (await tryServe(pkgFilePath)) return;
        } catch {}
      }
    }

    res.writeHead(404, CORS_HEADERS);
    res.end("Not found");
  });
}

export function startSyncServer({ cwd = __dirname, port = DEFAULT_PORT, packageDir = __dirname } = {}) {
  const targetCwd = path.resolve(cwd);
  const server = createSyncServer({ cwd: targetCwd, packageDir });
  server.listen(port, "127.0.0.1", () => {
    console.log(`Design Control Dock v4 running at http://127.0.0.1:${port} (cwd: ${targetCwd})`);
  });
  return server;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isDirectRun) {
  startSyncServer({ cwd: __dirname, port: DEFAULT_PORT, packageDir: __dirname });
}
