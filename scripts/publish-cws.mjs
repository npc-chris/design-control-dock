#!/usr/bin/env node
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const DEFAULT_EXTENSION_ID = "abdnejdlnojlfpndkfceflinkleknjkn";
const VALID_MODES = new Set(["dry-run", "upload-only", "stage-publish", "publish-default"]);

const printHelp = () => {
  console.log(`Chrome Web Store API v2 Publisher (Design Control Dock)

Usage:
  node scripts/publish-cws.mjs [options]

Options:
  --mode <mode>            One of: dry-run, upload-only (default), stage-publish, publish-default
  --zip <path>             Path to packaged extension .zip (default: ./design-control-dock-extension.zip)
  --extension-id <id>      32-char Chrome Web Store item ID (default: $CWS_EXTENSION_ID or ${DEFAULT_EXTENSION_ID})
  --publisher-id <id>      Chrome Web Store publisher ID (default: $CWS_PUBLISHER_ID)
  --dry-run                Alias for --mode dry-run
  -h, --help               Show this help message

Required Environment Variables (live modes):
  CWS_PUBLISHER_ID         Developer Dashboard publisher ID
  And either CWS_ACCESS_TOKEN OR all three OAuth2 credentials:
  CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN`);
};

const parseArgs = (argv) => {
  const opts = {
    mode: process.env.CWS_PUBLISH_MODE || "upload-only",
    zipPath: path.join(ROOT_DIR, "design-control-dock-extension.zip"),
    extensionId: process.env.CWS_EXTENSION_ID || DEFAULT_EXTENSION_ID,
    publisherId: process.env.CWS_PUBLISHER_ID || "",
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      printHelp();
      process.exit(0);
    }
    if (arg === "--dry-run") {
      opts.mode = "dry-run";
      continue;
    }
    if (arg === "--mode" && argv[i + 1]) {
      opts.mode = argv[++i];
      continue;
    }
    if (arg === "--zip" && argv[i + 1]) {
      opts.zipPath = path.resolve(argv[++i]);
      continue;
    }
    if (arg === "--extension-id" && argv[i + 1]) {
      opts.extensionId = argv[++i].trim();
      continue;
    }
    if (arg === "--publisher-id" && argv[i + 1]) {
      opts.publisherId = argv[++i].trim();
      continue;
    }
    throw new Error(`Unknown or incomplete argument: ${arg}`);
  }

  if (!VALID_MODES.has(opts.mode)) {
    throw new Error(`Invalid --mode "${opts.mode}". Expected one of: ${[...VALID_MODES].join(", ")}`);
  }
  if (!/^[a-p]{32}$/.test(opts.extensionId)) {
    throw new Error(`Invalid extension ID "${opts.extensionId}". Expected 32 lowercase characters [a-p].`);
  }
  return opts;
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const readJsonSafe = async (res) => {
  const text = await res.text();
  try {
    return { json: text ? JSON.parse(text) : {}, text };
  } catch {
    return { json: null, text };
  }
};

const getAccessToken = async () => {
  if (process.env.CWS_ACCESS_TOKEN) return process.env.CWS_ACCESS_TOKEN.trim();

  const clientId = (process.env.CWS_CLIENT_ID || "").trim();
  const clientSecret = (process.env.CWS_CLIENT_SECRET || "").trim();
  const refreshToken = (process.env.CWS_REFRESH_TOKEN || "").trim();

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing OAuth credentials. Provide CWS_ACCESS_TOKEN or all of CWS_CLIENT_ID, CWS_CLIENT_SECRET, CWS_REFRESH_TOKEN."
    );
  }

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
  });

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const { json, text } = await readJsonSafe(res);
  if (!res.ok || !json?.access_token) {
    throw new Error(`OAuth token exchange failed (HTTP ${res.status}): ${json?.error_description || json?.error || text}`);
  }
  return json.access_token;
};

const waitForUpload = async ({ publisherId, extensionId, token, initialState }) => {
  let state = initialState;
  const maxAttempts = 12;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    if (state === "SUCCEEDED") return state;
    if (state === "FAILED" || state === "NOT_FOUND") {
      throw new Error(`Chrome Web Store upload reported failure state: ${state}`);
    }
    console.log(`Upload state "${state}" — polling :fetchStatus (${attempt}/${maxAttempts})...`);
    await sleep(5000);

    const statusUrl = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(publisherId)}/items/${encodeURIComponent(extensionId)}:fetchStatus`;
    const res = await fetch(statusUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const { json, text } = await readJsonSafe(res);
    if (!res.ok) {
      throw new Error(`:fetchStatus failed (HTTP ${res.status}): ${json?.error?.message || text}`);
    }
    state = json?.lastAsyncUploadState || "UPLOAD_STATE_UNSPECIFIED";
  }

  if (state !== "SUCCEEDED") {
    throw new Error(`Timed out waiting for Chrome Web Store upload completion (last state: ${state})`);
  }
  return state;
};

const main = async () => {
  const opts = parseArgs(process.argv.slice(2));
  const zipBuf = await fs.readFile(opts.zipPath);
  if (zipBuf.length < 22 || zipBuf.readUInt32LE(0) !== 0x04034b50) {
    throw new Error(`Invalid ZIP archive at ${opts.zipPath}`);
  }

  const manifestRaw = await fs.readFile(path.join(ROOT_DIR, "extension", "manifest.json"), "utf8");
  const manifest = JSON.parse(manifestRaw);
  const sha256 = crypto.createHash("sha256").update(zipBuf).digest("hex");

  console.log(`Extension: ${manifest.name} v${manifest.version} (ID: ${opts.extensionId})`);
  console.log(`Package:   ${path.basename(opts.zipPath)} (${zipBuf.length} bytes, sha256:${sha256.slice(0, 12)}...)`);
  console.log(`Mode:      ${opts.mode}`);

  if (opts.mode === "dry-run") {
    const hasTokenAuth = Boolean(process.env.CWS_ACCESS_TOKEN);
    const hasOAuth = Boolean(process.env.CWS_CLIENT_ID && process.env.CWS_CLIENT_SECRET && process.env.CWS_REFRESH_TOKEN);
    console.log(`Publisher ID configured: ${Boolean(opts.publisherId)}`);
    console.log(`Auth configured:         ${hasTokenAuth ? "access_token" : hasOAuth ? "oauth_refresh" : "not set (expected in CI secrets)"}`);
    console.log("Dry-run checks passed. No Chrome Web Store API requests were sent.");
    return;
  }

  if (!opts.publisherId) {
    throw new Error("Missing CWS_PUBLISHER_ID environment variable or --publisher-id flag.");
  }

  const token = await getAccessToken();
  const uploadUrl = `https://chromewebstore.googleapis.com/upload/v2/publishers/${encodeURIComponent(opts.publisherId)}/items/${encodeURIComponent(opts.extensionId)}:upload`;

  console.log("Uploading package to Chrome Web Store API v2...");
  const uploadRes = await fetch(uploadUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/zip",
      "Content-Length": String(zipBuf.length),
    },
    body: zipBuf,
  });
  const { json: uploadJson, text: uploadText } = await readJsonSafe(uploadRes);
  if (!uploadRes.ok) {
    throw new Error(`Upload failed (HTTP ${uploadRes.status}): ${uploadJson?.error?.message || uploadText}`);
  }

  const finalUploadState = await waitForUpload({
    publisherId: opts.publisherId,
    extensionId: opts.extensionId,
    token,
    initialState: uploadJson?.uploadState || "SUCCEEDED",
  });
  console.log(`Upload completed (${finalUploadState}), version: ${uploadJson?.crxVersion || manifest.version}`);

  if (opts.mode === "upload-only") {
    console.log("Mode is upload-only: draft uploaded without submitting for store review.");
    return;
  }

  const publishType = opts.mode === "stage-publish" ? "STAGED_PUBLISH" : "DEFAULT_PUBLISH";
  const publishUrl = `https://chromewebstore.googleapis.com/v2/publishers/${encodeURIComponent(opts.publisherId)}/items/${encodeURIComponent(opts.extensionId)}:publish`;

  console.log(`Submitting Chrome Web Store item with publishType=${publishType}...`);
  const publishRes = await fetch(publishUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ publishType }),
  });
  const { json: publishJson, text: publishText } = await readJsonSafe(publishRes);
  if (!publishRes.ok) {
    throw new Error(`Publish failed (HTTP ${publishRes.status}): ${publishJson?.error?.message || publishText}`);
  }

  console.log(`Publish response state: ${publishJson?.state || "submitted"}`);
};

main().catch((err) => {
  console.error(`ERROR: ${err?.message || err}`);
  process.exit(1);
});
