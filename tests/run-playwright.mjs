import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { createSyncServer } from "../sync-server.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const FIXTURES_DIR = path.join(__dirname, "fixtures");
const require = createRequire(import.meta.url);

function resolvePlaywright() {
  const candidates = [];
  if (process.env.PLAYWRIGHT_MODULE) candidates.push(process.env.PLAYWRIGHT_MODULE);
  candidates.push(path.join(ROOT_DIR, "node_modules", "playwright"));

  const globalNodeModules = path.join(process.env.APPDATA || "", "npm", "node_modules", "playwright");
  if (process.env.APPDATA) candidates.push(globalNodeModules);

  const npxRoot = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), ".npm"), "npm-cache", "_npx");
  if (fs.existsSync(npxRoot)) {
    for (const dir of fs.readdirSync(npxRoot)) {
      candidates.push(path.join(npxRoot, dir, "node_modules", "playwright"));
    }
  }

  let fallbackMod = null;
  for (const cand of candidates) {
    if (!cand || !fs.existsSync(cand)) continue;
    try {
      const mod = require(cand);
      if (!fallbackMod) fallbackMod = mod;
      const exe = mod.chromium?.executablePath?.();
      if (exe && fs.existsSync(exe)) return mod;
    } catch {}
  }
  if (fallbackMod) return fallbackMod;
  throw new Error("Playwright module not found. Install playwright or set PLAYWRIGHT_MODULE.");
}

function listenEphemeral(server, host = "127.0.0.1") {
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, host, () => {
      const addr = server.address();
      resolve(addr.port);
    });
  });
}

async function waitForDock(page) {
  await page.waitForSelector("#design-control-dock-host", { state: "attached" });
  await page.waitForFunction(() => Boolean(document.getElementById("design-control-dock-host")?.shadowRoot?.getElementById("pickBtn")));
}

const { chromium } = resolvePlaywright();

// Start servers on ephemeral ports
const mainServer = createSyncServer({ cwd: ROOT_DIR, packageDir: ROOT_DIR });
const mainPort = await listenEphemeral(mainServer, "127.0.0.1");

const crossCssServer = http.createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/css; charset=utf-8" });
  res.end(".csp-card { box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08); }\n");
});
const crossPort = await listenEphemeral(crossCssServer, "127.0.0.1");

const fixtureServer = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/dock.js") {
    res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8" });
    res.end(fs.readFileSync(path.join(ROOT_DIR, "dock.js")));
    return;
  }
  const safeName = urlPath.replace(/^\/+/, "");
  const filePath = path.resolve(FIXTURES_DIR, safeName);
  const rel = path.relative(FIXTURES_DIR, filePath);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel) || !fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end("Not found");
    return;
  }
  const html = fs.readFileSync(filePath, "utf8").replaceAll("__CROSS_PORT__", String(crossPort));
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
  res.end(html);
});
const fixturePort = await listenEphemeral(fixtureServer, "127.0.0.1");

const browser = await chromium.launch({ headless: true });
let passed = 0;
let failed = 0;

async function runCase(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`[PASS] ${name}`);
  } catch (err) {
    failed++;
    console.error(`[FAIL] ${name}:`, err?.stack || err);
  }
}

try {
  // 1. Landing Page + Bookmarklet (#4)
  await runCase("1. Landing page token scrub & Bookmarklet (#4)", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${mainPort}/index.html`, { waitUntil: "networkidle" });
    await waitForDock(page);

    const href = await page.getAttribute("#bookmarkletLink", "href");
    assert.ok(href?.startsWith("javascript:"), "Bookmarklet href must start with javascript:");
    assert.ok(href.includes("https://design-control-dock.vercel.app/dock.js"));

    await page.locator("#bookmarkletLink").scrollIntoViewIfNeeded();
    // Collapse dock so bottom-right floating dock doesn't intercept #bookmarkletLink click
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("collapseBtn").click());
    await page.click("#bookmarkletLink");
    const expandedAfterClick = await page.evaluate(() => !document.getElementById("design-control-dock-host").shadowRoot.getElementById("dock").classList.contains("collapsed"));
    assert.equal(expandedAfterClick, true, "Bookmarklet click on landing page should toggle dock back open");

    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      const inp = s.querySelector('[data-token-key="--accent"] .color-hex');
      inp.value = "#0ea5e9";
      inp.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const liveVal = await page.locator("#valAcc").textContent();
    assert.equal(liveVal?.trim(), "#0ea5e9");
    assert.equal(errors.length, 0, `Unexpected page errors: ${errors.join("; ")}`);
    await context.close();
  });

  // 2. Tailwind v4 @theme + computed [data-dcd] Reset + Ctrl+Z undo
  await runCase("2. Tailwind v4 @theme tokens, computed [data-dcd] cleanup & Ctrl+Z", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${fixturePort}/tailwind-v4.html`, { waitUntil: "networkidle" });
    await page.addScriptTag({ url: "/dock.js" });
    await waitForDock(page);

    const hasBrandVar = await page.evaluate(() => Boolean(document.getElementById("design-control-dock-host").shadowRoot.querySelector('[data-token-key="--color-brand"]')));
    assert.ok(hasBrandVar, "Should discover Tailwind v4 --color-brand token");

    // Mutate a computed token (if present) and verify Ctrl+Z undo & Reset cleanup
    const computedKey = await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      const row = s.querySelector('[data-token-key^="cmp:"]');
      if (!row) return null;
      const key = row.dataset.tokenKey;
      const hex = row.querySelector(".color-hex");
      if (hex) {
        hex.value = "#10b981";
        hex.dispatchEvent(new Event("change", { bubbles: true }));
      }
      return key;
    });
    assert.ok(computedKey, "Expected computed fallback token on Tailwind fixture");
    const taggedBeforeReset = await page.evaluate(() => document.querySelectorAll("[data-dcd]").length);
    assert.ok(taggedBeforeReset > 0, "Expected [data-dcd] elements after computed token edit");

    // Ctrl+Z coalesced undo on --color-brand
    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      const inp = s.querySelector('[data-token-key="--color-brand"] .color-hex');
      inp.value = "#ff0055";
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      s.getElementById("dock").focus();
    });
    await page.keyboard.press("Control+z");
    const brandAfterUndo = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--color-brand").trim());
    assert.equal(brandAfterUndo, "#2563eb");

    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("resetBtn").click());
    const taggedAfterReset = await page.evaluate(() => document.querySelectorAll("[data-dcd]").length);
    assert.equal(taggedAfterReset, 0, "Reset must remove all [data-dcd] tags");
    await context.close();
  });

  // 3. Next.js CSS Modules + Apply-to-all + inline text + SPA theme Refresh
  await runCase("3. Next.js CSS Modules, Apply-to-all, inline edit & theme Refresh", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${fixturePort}/nextjs-css-modules.html`, { waitUntil: "networkidle" });
    await page.addScriptTag({ url: "/dock.js" });
    await waitForDock(page);

    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("pickBtn").click());
    await page.click(".Card_shell__x9f2a", { position: { x: 8, y: 8 } });
    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      s.getElementById("simCheck").click();
      const fillInp = s.querySelectorAll("#body .color-hex");
      const first = fillInp[0];
      first.value = "#fef2f2";
      first.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const bgCounts = await page.evaluate(() => Array.from(document.querySelectorAll(".Card_shell__x9f2a")).filter((c) => c.style.backgroundColor).length);
    assert.equal(bgCounts, 2, "Apply-to-all should style both hashed CSS Module cards");

    // Inline double-click text edit on leaf heading
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("pickBtn").click());
    await page.dblclick(".Card_title__m3p1q");
    await page.keyboard.press("Control+a");
    await page.keyboard.type("Updated Module");
    await page.locator(".Card_title__m3p1q").first().evaluate((el) => el.blur());
    assert.equal(await page.locator(".Card_title__m3p1q").first().textContent(), "Updated Module");

    // Reset restores pristine cards and text
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("resetBtn").click());
    assert.equal(await page.locator(".Card_title__m3p1q").first().textContent(), "Module Card One");
    const bgAfterReset = await page.evaluate(() => Array.from(document.querySelectorAll(".Card_shell__x9f2a")).filter((c) => c.style.cssText.trim() !== "").map((c) => c.getAttribute("style")));
    assert.equal(bgAfterReset.length, 0, `Expected no inline styles after Reset, got: ${JSON.stringify(bgAfterReset)}`);

    // SPA theme toggle triggers Refresh indicator on Tokens tab
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector('[data-tab="tokens"]').click());
    await page.click("#themeToggleBtn");
    await page.waitForFunction(() => document.getElementById("design-control-dock-host")?.shadowRoot?.getElementById("rescanBtn")?.textContent?.includes("Refresh"));
    await context.close();
  });

  // 4. Strict CSP + Cross-Origin Stylesheet SPA
  await runCase("4. Strict CSP + cross-origin stylesheet SecurityError handling", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${fixturePort}/strict-csp-spa.html`, { waitUntil: "networkidle" });
    await page.addScriptTag({ url: "/dock.js" });
    await waitForDock(page);

    // Verify cross-origin stylesheet is present & triggers SecurityError if read, yet dock discovered computed tokens cleanly
    const tokenCount = await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      return s.querySelectorAll("[data-token-key]").length;
    });
    assert.ok(tokenCount > 0, "Expected computed token discovery under strict CSP + cross-origin sheet");
    assert.equal(errors.length, 0, `Strict CSP page errors: ${errors.join("; ")}`);
    await context.close();
  });

  // 5. Pluck Capture v2 (#5), Shift+Click Multi-Select (#6) & DPR Screenshot (#7)
  await runCase("5. Pluck Capture v2, Shift+Click multi-select & DPR screenshot (#5-#7)", async () => {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      permissions: ["clipboard-read", "clipboard-write"],
    });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${mainPort}/index.html`, { waitUntil: "networkidle" });
    await waitForDock(page);

    // Multi-select two buttons
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("pickBtn").click());
    await page.click("article.card .btn-primary", { modifiers: ["Shift"] });
    await page.click("article.card .btn:not(.btn-primary)", { modifiers: ["Shift"] });
    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      s.getElementById("captureBtn").click();
    });
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(clip.includes("Group Item 1/2") && clip.includes("<"), "Expected group HTML+CSS capture");
    assert.equal(await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".capture-bar, #shotCodeBtn, [data-cap-fmt]") === null), true, "Pluck format bar must be removed");

    // Pick .spec-box with inline SVG + footer CTA sends a screenshot with the export (mock DPR=2)
    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      const d = s.getElementById("dock");
      d.style.left = "16px";
      d.style.right = "auto";
      document.querySelector(".spec-box").scrollIntoView({ block: "center" });
      const pb = s.getElementById("pickBtn");
      if (!pb.classList.contains("active")) pb.click();
    });
    await page.click(".spec-box", { position: { x: 10, y: 10 } });
    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      s.getElementById("captureBtn").click();
    });
    const svgClip = await page.evaluate(() => navigator.clipboard.readText());
    const selNow = await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".sel-badge")?.textContent || "");
    assert.ok(svgClip.includes("<svg"), `sel=${selNow} clip=${svgClip.slice(0, 220)}`);

    await page.evaluate(() => {
      window.__DCD_CAPTURE_TAB_OVERRIDE__ = async () => {
        const c = document.createElement("canvas");
        c.width = window.innerWidth * window.devicePixelRatio;
        c.height = window.innerHeight * window.devicePixelRatio;
        return c.toDataURL("image/png");
      };
      document.getElementById("design-control-dock-host").shadowRoot.getElementById("copyBtn").click();
    });
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("status").textContent.includes("PNG ("));
    await context.close();
  });

  // 6. Mesurer Alt-hover distance overlays (#8) & Toggle Measurer (ibelick/mesurer without Comments)
  await runCase("6. Mesurer Alt-hover distances & Toggle Measurer (no Comments)", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    await page.goto(`http://127.0.0.1:${mainPort}/index.html`, { waitUntil: "networkidle" });
    await waitForDock(page);

    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("pickBtn").click());
    await page.click("article.card .btn-primary");
    const cancelBox = await page.locator("article.card .btn:not(.btn-primary)").boundingBox();
    await page.keyboard.down("Alt");
    await page.mouse.move(cancelBox.x + cancelBox.width / 2, cancelBox.y + cancelBox.height / 2);
    const pills = await page.evaluate(() => Array.from(document.querySelectorAll("#__dcd-measure-overlay .dcd-measure-pill")).map((p) => p.textContent));
    assert.ok(pills.includes("8px"), `Expected 8px distance pill, got ${JSON.stringify(pills)}`);
    await page.keyboard.up("Alt");
    assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("__dcd-measure-overlay")).display), "none");

    // Simulate webpage where another extension exposes window.chrome.runtime.sendMessage without runtime.id
    await page.evaluate(() => {
      window.chrome = {
        runtime: {
          sendMessage() {
            throw new TypeError("chrome.runtime.sendMessage() called from a webpage must specify an Extension ID");
          },
        },
      };
    });

    // Toggle Measurer on -> mounts Shadow DOM toolbar with NO Comments button
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("mesurerBtn").click());
    await page.waitForFunction(() => Boolean(document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelector("[data-mesurer-root]")));
    const mInfo = await page.evaluate(() => {
      const sr = document.getElementById("dcd-mesurer-host").shadowRoot;
      const commentBtns = sr.querySelectorAll('[aria-label*="Comment" i], [data-mesurer-comment-ui]');
      const btns = sr.querySelectorAll("button").length;
      const dockSr = document.getElementById("design-control-dock-host").shadowRoot;
      const dockActive = dockSr.getElementById("mesurerBtn").classList.contains("mesurer-active");
      const statusText = dockSr.getElementById("status").textContent.trim();
      return { commentCount: commentBtns.length, btns, dockActive, statusText };
    });
    assert.equal(mInfo.commentCount, 0, "Comments UI must not exist inside embedded Measurer");
    assert.ok(mInfo.btns > 5, "Expected Mesurer toolbar buttons to render");
    assert.equal(mInfo.dockActive, true, "Expected mesurerBtn active state");
    assert.equal(mInfo.statusText, "", `Expected no error status, got ${mInfo.statusText}`);

    // Pressing 'm' should not activate comment mode
    await page.keyboard.press("m");
    const hasCommentDraft = await page.evaluate(() => Boolean(document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelector("[data-mesurer-comment-ui]")));
    assert.equal(hasCommentDraft, false);

    // Toggle Measurer off cleanly, then re-open cleanly
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("mesurerBtn").click());
    await page.waitForFunction(() => !document.getElementById("dcd-mesurer-host"));
    assert.equal(await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("mesurerBtn").classList.contains("mesurer-active")), false);
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("mesurerBtn").click());
    await page.waitForFunction(() => Boolean(document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelector("[data-mesurer-root]")));

    // Unified Undo (Ctrl+Z & #undoBtn) across Dock tokens and Mesurer guides
    const origAccent = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
    const setAccent = async (hex) => {
      await page.evaluate((val) => {
        const s = document.getElementById("design-control-dock-host").shadowRoot;
        s.querySelector('[data-tab="tokens"]')?.click();
        const inp = s.querySelector('[data-token-key="--accent"] .color-hex');
        inp.value = val;
        inp.dispatchEvent(new Event("change", { bubbles: true }));
      }, hex);
    };
    const getAccent = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim());
    const getGuideCount = () => page.evaluate(() => document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelectorAll('[data-mesurer-guide="true"]').length || 0);

    await setAccent("#112233");
    assert.equal(await getAccent(), "#112233");

    // Place a guide in Mesurer
    await page.keyboard.press("g");
    await page.mouse.click(220, 220);
    await page.waitForFunction(() => (document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelectorAll('[data-mesurer-guide="true"]').length || 0) >= 1);
    const guidesAfterPlace = await getGuideCount();

    await setAccent("#445566");
    assert.equal(await getAccent(), "#445566");

    // 1st Ctrl+Z undoes Dock token (#445566 -> #112233) without double-undoing Mesurer guide
    await page.keyboard.press("Control+z");
    assert.equal(await getAccent(), "#112233", "1st Ctrl+Z must revert Dock accent to #112233");
    assert.equal(await getGuideCount(), guidesAfterPlace, "1st Ctrl+Z must not double-undo Mesurer guide");

    // Dock #undoBtn undoes the Mesurer guide chronologically
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("undoBtn").click());
    await page.waitForFunction((prev) => (document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelectorAll('[data-mesurer-guide="true"]').length || 0) < prev, guidesAfterPlace);
    assert.equal(await getAccent(), "#112233", "Undoing Mesurer guide must keep Dock accent at #112233");

    // Next Ctrl+Z undoes the earlier Dock accent back to original
    await page.keyboard.press("Control+z");
    assert.equal(await getAccent(), origAccent, "3rd Ctrl+Z must revert Dock accent to initial value");

    // Unified Reset (Dock -> Mesurer): Dock #resetBtn clears both Dock edits and Mesurer guides while keeping Measurer open
    await setAccent("#778899");
    await page.mouse.click(260, 260);
    await page.waitForFunction(() => (document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelectorAll('[data-mesurer-guide="true"]').length || 0) >= 1);
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("resetBtn").click());
    await page.waitForFunction(() => (document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelectorAll('[data-mesurer-guide="true"]').length || 0) === 0);
    assert.equal(await getAccent(), origAccent, "Dock Reset must revert Dock accent");
    assert.ok(await page.evaluate(() => Boolean(document.getElementById("dcd-mesurer-host"))), "Dock Reset should keep Measurer mounted in clean state");

    // Unified Reset (Mesurer -> Dock): Mesurer Clear workspace resets both Mesurer and Dock edits
    await setAccent("#99aabb");
    assert.equal(await getAccent(), "#99aabb");
    await page.evaluate(() => {
      const dockSr = document.getElementById("design-control-dock-host").shadowRoot;
      dockSr.activeElement?.blur?.();
      document.activeElement?.blur?.();
    });
    await page.keyboard.press("Control+,");
    await page.waitForFunction(() => Boolean(document.getElementById("dcd-mesurer-host")?.shadowRoot?.querySelector('[aria-label="Clear workspace"]')));
    await page.evaluate(() => document.getElementById("dcd-mesurer-host").shadowRoot.querySelector('[aria-label="Clear workspace"]').click());
    await page.waitForFunction((expected) => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() === expected, origAccent);

    assert.deepStrictEqual(pageErrors, [], `Unexpected pageerror(s): ${JSON.stringify(pageErrors)}`);
    await context.close();
  });

  // 7. Encrypted Local Site Mod Persistence (#13)
  await runCase("7. Encrypted local site mod persistence & passphrase lock (#13)", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(`http://127.0.0.1:${mainPort}/index.html`, { waitUntil: "networkidle" });
    await waitForDock(page);

    const tabOrder = await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      return [...s.querySelectorAll(".tabs .tab")].map((el) => el.textContent.trim());
    });
    assert.deepStrictEqual(tabOrder, ["Tokens", "Element", "Mods", "Notes"], `Expected Notes last, got ${JSON.stringify(tabOrder)}`);

    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      const inp = s.querySelector('[data-token-key="--accent"] .color-hex');
      inp.value = "#123456";
      inp.dispatchEvent(new Event("change", { bubbles: true }));
      s.querySelector('[data-tab="mods"]').click();
    });

    const hasOverflow = await page.evaluate(() => {
      const b = document.getElementById("design-control-dock-host").shadowRoot.getElementById("body");
      return b.scrollWidth > b.clientWidth;
    });
    assert.strictEqual(hasOverflow, false, "Mods tab body must not overflow horizontally");

    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("saveModBtn").click());
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".mod-pill")?.textContent === "Active");

    const lsRaw = await page.evaluate(() => localStorage.getItem(`__dcd_mod_vault_v1:${location.origin}`));
    assert.ok(lsRaw && !lsRaw.includes("#123456"), "Vault must not store plaintext in localStorage");

    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("toggleModBtn").click());
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".mod-pill")?.textContent === "Paused");
    await page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("toggleModBtn").click());
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".mod-pill")?.textContent === "Active");

    await page.reload({ waitUntil: "networkidle" });
    await page.waitForFunction(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() === "#123456");

    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      s.querySelector('[data-tab="mods"]').click();
      s.getElementById("modLockToggleBtn").click();
    });
    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      s.getElementById("modPassInput").value = "pass-1234";
      s.getElementById("saveModBtn").click();
    });
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("status").textContent.includes("locked"));

    await page.reload({ waitUntil: "networkidle" });
    await waitForDock(page);
    await page.evaluate(() => {
      document.getElementById("design-control-dock-host").shadowRoot.querySelector('[data-tab="mods"]').click();
    });
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".mod-pill")?.textContent === "Locked");
    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      s.getElementById("modPassInput").value = "pass-1234";
      s.getElementById("modUnlockBtn").click();
    });
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".mod-pill")?.textContent === "Active");

    await page.evaluate(() => {
      const s = document.getElementById("design-control-dock-host").shadowRoot;
      s.getElementById("clearModBtn").click();
    });
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.querySelector(".mod-pill")?.textContent === "Unsaved");
    await context.close();
  });

  // 8. CLI sync-server.mjs (#10): PNA header, cwd isolation, 403 traversal
  await runCase("8. CLI sync-server.mjs PNA header, cwd isolation & 403 guard (#10)", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "dcd-matrix-cli-"));
    const cliPort = 4398;
    const cliProc = spawn(process.execPath, [path.join(ROOT_DIR, "bin", "design-control-dock.mjs"), "--port", String(cliPort), "--dir", tmpDir]);
    try {
      await new Promise((r) => setTimeout(r, 600));
      const dockRes = await fetch(`http://127.0.0.1:${cliPort}/dock.js`);
      assert.equal(dockRes.status, 200);
      assert.equal(dockRes.headers.get("access-control-allow-private-network"), "true");

      const syncRes = await fetch(`http://127.0.0.1:${cliPort}/api/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromServer: false, sourceUrl: "https://app.test:3000", handoff: "# Handoff", cssPatch: "body{}" }),
      });
      assert.equal(syncRes.status, 200);
      assert.ok(fs.existsSync(path.join(tmpDir, "captures", "app.test-3000-handoff.md")));

      // Raw HTTP request so fetch URL normalization doesn't strip /..%2F
      const travStatus = await new Promise((resolve, reject) => {
        const req = http.get(`http://127.0.0.1:${cliPort}/..%2Fpackage.json`, (res) => resolve(res.statusCode));
        req.on("error", reject);
      });
      assert.equal(travStatus, 403);
    } finally {
      cliProc.kill();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  // 9. Hover-to-close logo: brief hover keeps logo, long hover arms Close, click hides dock (not collapse), toggle reopens
  await runCase("9. Logo hover-to-close hides dock; toolbar toggle reopens it", async () => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const pageErrors = [];
    page.on("pageerror", (e) => pageErrors.push(e.message));
    await page.goto(`http://127.0.0.1:${mainPort}/index.html`, { waitUntil: "networkidle" });
    await waitForDock(page);

    const logo = page.locator("#design-control-dock-host").locator("#logoBtn");
    const isArmed = () => page.evaluate(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("logoBtn").classList.contains("armed"));

    await logo.hover();
    await page.waitForTimeout(250);
    assert.equal(await isArmed(), false, "Logo must not turn into Close on a brief hover");
    await page.mouse.move(5, 5);
    await page.waitForTimeout(1100);
    assert.equal(await isArmed(), false, "Leaving the logo must cancel the pending Close swap");

    await logo.hover();
    await page.waitForFunction(() => document.getElementById("design-control-dock-host").shadowRoot.getElementById("logoBtn").classList.contains("armed"), null, { timeout: 3000 });
    await logo.click();
    const closed = await page.evaluate(() => {
      const h = document.getElementById("design-control-dock-host");
      return { display: getComputedStyle(h).display, mounted: window.__DESIGN_DOCK_MOUNTED__ === true };
    });
    assert.equal(closed.display, "none", "Dock must be hidden after Close");
    assert.equal(closed.mounted, true);

    // Toolbar icon re-injects dock.js -> design-dock:toggle -> reopens expanded
    await page.evaluate(() => window.dispatchEvent(new CustomEvent("design-dock:toggle")));
    const reopened = await page.evaluate(() => {
      const h = document.getElementById("design-control-dock-host");
      return { display: getComputedStyle(h).display, collapsed: h.shadowRoot.getElementById("dock").classList.contains("collapsed") };
    });
    assert.notEqual(reopened.display, "none", "Dock must reappear on toggle");
    assert.equal(reopened.collapsed, false, "Dock must reopen expanded");
    assert.deepStrictEqual(pageErrors, [], `Unexpected pageerror(s): ${JSON.stringify(pageErrors)}`);
    await context.close();
  });
} finally {
  await browser.close();
  mainServer.close();
  fixtureServer.close();
  crossCssServer.close();
}

console.log(`\nPlaywright Matrix Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
