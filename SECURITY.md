# Security Policy

## Supported Versions

| Surface / Version | Supported |
| :--- | :--- |
| `main` (`v4.1.x` dock, CLI & sync server) | Yes |
| Chrome Web Store Extension (`v4.0.0` MV3) | Yes |
| Earlier prototypes | No |

---

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report them privately using **[GitHub Private Vulnerability Reporting](https://github.com/npc-chris/design-control-dock/security/advisories/new)** on this repository. Include:
- Affected component (`extension/`, `dock.js`, `sync-server.mjs`, `bin/`, or `scripts/`)
- Clear reproduction steps or proof-of-concept
- Potential impact (e.g., CSP bypass, path traversal, XSS inside Shadow DOM, privilege escalation)

We aim to acknowledge reports within 72 hours and coordinate a fix before public disclosure.

---

## Security Architecture & Guarantees

Design Control Dock is built around minimal privileges and local-only execution:

1. **Least-Privilege Extension Permissions (`extension/manifest.json` & `extension/background.js`):**
   - Requests **only** `activeTab` and `scripting` (Manifest V3).
   - Never requests `<all_urls>` host permissions, cookies, history, or persistent background network access.
   - `extension/background.js` explicitly skips restricted browser schemes (`chrome://`, `edge://`, `about:`, `chrome-extension://`, `devtools://`).
   - Only handles two internal messages from active-tab execution:
     - `DCD_CAPTURE_VISIBLE_TAB`: calls `chrome.tabs.captureVisibleTab(sender.tab.windowId, { format: "png" })` scoped to the user-invoked tab for local client-side canvas cropping.
     - `DCD_LOAD_MESURER`: injects only the packaged static local `"mesurer-bundle.js"` file into `sender.tab.id`.
   - Collects **zero** telemetry, analytics, or external requests (besides loading `/dock.js` / `/mesurer-bundle.js` with `Access-Control-Allow-Origin: *` in `vercel.json` when using the Bookmarklet).

2. **Shadow DOM Isolation & XSS Prevention (`dock.js`):**
   - All dock UI renders inside `#design-control-dock-host` Shadow DOM (`attachShadow({ mode: "open" })`); embedded Measurer mounts separately inside `#dcd-mesurer-host`.
   - Dynamic page strings (selectors, CSS values, token names, filter queries, origins) are escaped via `escHtml()` or assigned via `.textContent` / `.value` instead of unescaped HTML interpolation.

3. **Local Sync Server Hardening (`sync-server.mjs`):**
   - Binds strictly to loopback `127.0.0.1` (never `0.0.0.0`).
   - Static file serving validates paths using `path.relative(targetCwd, cwdFilePath)`, rejects null bytes and malformed URI encodings, and verifies `stat.isFile()`.
   - External site syncs (`fromServer !== true`) cannot overwrite root `tokens.json` / `tokens.css` / `overrides.css`; outputs are isolated under `captures/` using strict allowlisted hostnames (`[a-z0-9.-]`) verified to stay inside `capturesDir`.
   - Emits `Access-Control-Allow-Private-Network: true` intentionally for local-only developer sync while keeping all filesystem writes inside `cwd`.

4. **Encrypted Client-Side Site Mods (`Mods` Tab):**
   - Saved site mods never leave the user's device and never write plaintext styles, tokens, or notes to `localStorage`.
   - Uses native Web Crypto (`crypto.subtle`) **AES-256-GCM** with a fresh random 96-bit IV per write and a non-extractable 256-bit `CryptoKey` stored in IndexedDB (`__dcd_vault_db`).
   - Passphrase-locked vaults and exported `.dcdmod.json` files derive keys via **PBKDF2-SHA256** (250,000 iterations, random 128-bit salt).
   - Refuses persistence on insecure plain HTTP non-localhost origins where `window.isSecureContext` / `crypto.subtle` is unavailable.

---

## CI/CD Security & Deferred Automation

- **Manual-Only Chrome Web Store Release Workflow (`.github/workflows/release-webstore.yml`):**
  - Triggers strictly on `workflow_dispatch` — never automatically on `pull_request` or `push`, preventing untrusted PRs from accessing release secrets.
  - Defaults to `upload-only` draft uploads, verifies `dock.js == extension/dock.js` and `mesurer-bundle.js == extension/mesurer-bundle.js` equality before packaging, and calls Chrome Web Store API v2 directly via zero-dependency [`scripts/publish-cws.mjs`](./scripts/publish-cws.mjs) with no third-party store upload actions.
- **Deferred Security Automation:** Automated dependency monitoring (`.github/dependabot.yml`) and static analysis (`.github/workflows/codeql.yml`) remain tracked on the roadmap as deferred items.
