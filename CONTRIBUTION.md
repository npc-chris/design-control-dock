# Contributing to Design Control Dock

Thank you for helping build **Design Control Dock**! Check open tasks and future `v5` tracks on the **[GitHub Project Board](https://github.com/users/npc-chris/projects/4)** (filter by `good first issue` or `help wanted`).

---

## Repository Layout

| Path | Purpose |
| :--- | :--- |
| `dock.js` | Core Shadow DOM dock (`Tokens`, `Element`, `Mods`, `Notes`), 3-source token engine, group capture, and exporters. |
| `mesurer-bundle.js` | Standalone embedded build of [`ibelick/mesurer`](https://github.com/ibelick/mesurer) (MIT, Comments UI removed). |
| `extension/dock.js` & `extension/mesurer-bundle.js` | Packaged copies inside `extension/` (must remain identical to root files — synced via `npm run pack:extension`). |
| `extension/manifest.json` | Manifest V3 extension config (`activeTab` + `scripting` only). |
| `extension/background.js` | Toolbar injector, restricted-tab guard, and `DCD_CAPTURE_VISIBLE_TAB` / `DCD_LOAD_MESURER` message handlers. |
| `extension/icons/` | Chrome Web Store & browser toolbar icons (`16`, `32`, `48`, `128px`). |
| `bin/design-control-dock.mjs` | Zero-dependency `npx design-control-dock` CLI entrypoint (`-p/--port`, `-d/--dir`, `-v/--version`, `-h/--help`). |
| `sync-server.mjs` | Zero-dependency local HTTP sync server (`127.0.0.1:4321`) with path traversal and origin capture isolation. |
| `scripts/pack-extension.mjs` | Deterministic pure-Node extension sync + ZIP builder generating `design-control-dock-extension.zip`. |
| `scripts/publish-cws.mjs` | Zero-dependency Chrome Web Store API v2 uploader/publisher (`upload`, `:fetchStatus`, `:publish`). |
| `tests/run-playwright.mjs` & `tests/fixtures/` | 9-case Playwright cross-framework test matrix (Landing page, Tailwind v4, Next.js CSS Modules, strict-CSP SPA, Capture/Screenshots, Mesurer Undo/Reset, Encrypted Mods, CLI isolation, Hover-to-Close). |
| `index.html` & `privacy.html` | Interactive Architectural Drafting Bench landing page & Web Store privacy policy (deployed to Vercel). |
| `tokens.json` & `tokens.css` | Curated baseline design tokens for the landing page/demo. |
| `STORE_LISTING.md` & `store-assets/` | Chrome Web Store listing metadata and PNG promotional/screenshot assets. |
| `THIRD_PARTY_LICENSES.md` & `RELEASING.md` | Third-party MIT attribution (`ibelick/mesurer`) and release-tag + manual Web Store CI/CD guide. |
| `.github/workflows/release-webstore.yml` | Manual (`workflow_dispatch`-only) verification, ZIP packaging, GitHub Release, and Chrome Web Store publish workflow. |
| `design-control-dock-extension.zip` | Deterministic packaged archive of `extension/`. |

---

## Local Development Setup

**Prerequisites:** Node.js `>= 20` (zero runtime npm dependencies are required to run the server, CLI, dock, or extension packer).

```bash
git clone https://github.com/npc-chris/design-control-dock.git
cd design-control-dock
npm start
```

Open `http://127.0.0.1:4321` in any Chromium-based browser (or run `npx . --dir /path/to/another-project` from the repo root to test CLI isolation).

### Testing the Chromium Extension Locally
1. Run `npm run pack:extension` after editing `dock.js` or `mesurer-bundle.js` so `extension/` and `design-control-dock-extension.zip` stay in sync.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Click **Load unpacked** and select `extension/`.
4. Click **Reload** on the extension card whenever you re-sync `extension/` files.

---

## Contributor Rules & Checklist

Before opening a pull request:

1. **Sync extension copies and rebuild the package archive:**
   ```bash
   npm run pack:extension
   ```
2. **Validate JavaScript syntax with zero errors:**
   ```bash
   npm run check
   node --check scripts/publish-cws.mjs
   ```
3. **Run the Playwright cross-framework verification suite (when Playwright is available):**
   ```bash
   npm test
   ```
4. **Preserve zero-dependency runtime & strict MV3 permissions:**
   - Do not add build bundlers or runtime npm dependencies to `dock.js`, `sync-server.mjs`, `bin/`, or `scripts/`.
   - Do not add `<all_urls>` or broad host permissions to `extension/manifest.json` (`activeTab` + `scripting` only).
5. **Verify Shadow DOM, Undo/Reset & CSP safety:**
   - Test both locally (`http://127.0.0.1:4321`) and under strict CSP / cross-origin stylesheets (covered in `tests/run-playwright.mjs`).
   - Ensure **Reset** restores original inline `style` / attributes / text nodes, removes `[data-dcd]` tags, and clears Mesurer guides without unmounting Measurer.
6. **Open-source attribution:**
   - When adapting MIT-licensed code (such as `ibelick/mesurer`), update [`THIRD_PARTY_LICENSES.md`](./THIRD_PARTY_LICENSES.md) and attribution headers cleanly.

---

## Releases & Chrome Web Store CI/CD

Extension releases use annotated semver tags (`vX.Y.Z`) and a **manual-only** GitHub Actions workflow ([`.github/workflows/release-webstore.yml`](./.github/workflows/release-webstore.yml)) — it never triggers on PRs or pushes. See **[RELEASING.md](./RELEASING.md)** for full instructions.

---

## Priority Areas Looking for Collaborators

- **Two-Way Extension `Sync to Code`:** Enable direct sync from the Chrome Web Store extension into a running `npx design-control-dock` loopback target (with safe Private Network Access handling).
- **`Finder` & `Boards` (`v5` Roadmap):** Design discovery directory (`Finder`) and local/shareable link-tree boards (`Boards`) tracked on [GitHub Projects](https://github.com/users/npc-chris/projects/4).
- **Framework Test Fixtures:** Expand `tests/fixtures/` for additional frameworks and shadow-root / container-query edge cases.
- **Deferred Repository Security CI:** `.github/dependabot.yml` and `.github/workflows/codeql.yml` after the launch cycle.

---

## Security & Code of Conduct

- Never commit secrets, OAuth credentials, or local `captures/` / `handoff.md` / `overrides.css` artifacts.
- Report security issues privately via [`SECURITY.md`](./SECURITY.md) rather than opening a public issue.
