# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `main` (v4.x) | Yes |
| Earlier prototypes | No |

---

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Instead, report them privately using **[GitHub Private Vulnerability Reporting](https://github.com/npc-chris/design-control-dock/security/advisories/new)** on this repository. Include:
- Affected component (`extension/`, `dock.js`, or `sync-server.mjs`)
- Clear reproduction steps or proof-of-concept
- Potential impact (e.g., CSP bypass, path traversal, XSS inside Shadow DOM, privilege escalation)

We aim to acknowledge reports within 72 hours and coordinate a fix before public disclosure.

---

## Security Architecture & Guarantees

Design Control Dock is built around minimal privileges and local-only execution:

1. **Least-Privilege Extension Permissions (`extension/manifest.json`):**
   - Uses **only** `activeTab` and `scripting` (Manifest V3).
   - Never requests broad `<all_urls>` host permissions, cookies, history, or persistent background page access.
   - `extension/background.js` explicitly skips restricted browser schemes (`chrome://`, `edge://`, `about:`, `chrome-extension://`, `devtools://`).
   - Collects **zero** telemetry, analytics, or external network requests.

2. **Shadow DOM Isolation & XSS Prevention (`dock.js`):**
   - All dock UI renders inside an isolated Shadow DOM (`attachShadow({ mode: "open" })`).
   - Dynamic page strings (selectors, CSS values, token names, filter queries) are sanitized via `escHtml()` or assigned via `.textContent` / `.value` instead of raw HTML interpolation.

3. **Local Sync Server Hardening (`sync-server.mjs`):**
   - Binds strictly to loopback `127.0.0.1` (never `0.0.0.0`).
   - Static file serving validates paths using `path.relative(__dirname, filePath)`, rejects null bytes and malformed URI encodings, and verifies `stat.isFile()`.
   - External site syncs (`fromServer !== true`) cannot overwrite root `tokens.json` / `tokens.css`; outputs are isolated under `captures/` using strict allowlisted hostnames (`[a-z0-9.-]`) and verified to stay inside `CAPTURES_DIR`.
   - Emits `Access-Control-Allow-Private-Network: true` intentionally for local-only developer sync while keeping writes scoped to the local dock directory.

4. **Encrypted Client-Side Site Mods (`Mods` Tab):**
   - Saved site mods never leave the user's machine and never store plaintext styles, tokens, or notes in `localStorage`.
   - Uses native Web Crypto (`crypto.subtle`) **AES-256-GCM** with a fresh random 96-bit IV per write and a non-extractable 256-bit `CryptoKey` stored in IndexedDB (`__dcd_vault_db`).
   - Passphrase-locked vaults and portable `.dcdmod.json` files derive keys via **PBKDF2-SHA256** (250,000 iterations, random 128-bit salt).
   - Refuses persistence on insecure non-localhost plain HTTP origins where `window.isSecureContext` / `crypto.subtle` is unavailable.

---

## Planned Security Automation (Deferred)

- Automated dependency monitoring (`.github/dependabot.yml`) and static code scanning (`.github/workflows/codeql.yml`) are tracked in the project roadmap and deferred until after the Chromium Web Store & redesign milestone.
