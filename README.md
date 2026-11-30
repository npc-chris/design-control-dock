# Design Control Dock

> **Chrome Web Store (`v4.0.0`):** [Download Extension](https://chromewebstore.google.com/detail/abdnejdlnojlfpndkfceflinkleknjkn?utm_source=item-share-cb)  
> **Live Interactive Demo:** [https://design-control-dock.vercel.app](https://design-control-dock.vercel.app)  
> **Product Hunt:** [Design Control Dock on Product Hunt](https://www.producthunt.com/posts/design-control-dock)  
> **Roadmap & Collaborator Board:** [GitHub Projects](https://github.com/users/npc-chris/projects/4)

A zero-dependency, framework-agnostic floating design inspector, live token workbench, visual measurement dock, and AI handoff engine for any webpage — packaged as a **Chrome Web Store MV3 Chromium Extension**, a zero-install **Bookmarklet**, and a zero-dependency **`npx design-control-dock` CLI + local sync server**.

---

## Features (`v4.1.0` Codebase)

### 1. Dock Workbench & Unified Controls (`dock.js`)
- **Isolated Shadow DOM UI:** Four tabs in order — **Tokens**, **Element**, **Mods**, and **Notes** — wrapped inside an isolated `#design-control-dock-host` Shadow DOM.
- **Header Toolbar:** **Pick** element selector, **Note** annotation pin tool, **Toggle Measurer** ruler, **Undo (`Ctrl+Z` / `Cmd+Z`)**, **Reset**, and **Collapse (`Ctrl+Shift+D` / `Cmd+Shift+D`)**.
- **Hover-to-Close Brand Mark:** Hovering the top-left dock logo for `900ms` arms a **Close** button to hide the dock without discarding active edits; click the extension toolbar icon or press `Ctrl+Shift+D` to reopen expanded.

### 2. Unified 3-Source Token Engine (`Tokens`)
- **Local Server Tokens (`tokens.json`):** Edit design tokens live when served locally and sync back to `tokens.json`, `tokens.css`, `overrides.css`, and `handoff.md`.
- **Consumer-Ranked Stylesheet CSS Variables:** Scans nested CSS rules, `@media`/`@supports` branches, `@property` hints, and theme scopes (`[data-theme]`, `body`, etc.), ranking variables by live DOM usage and collapsing unused noise vars.
- **Computed Live Tokens (Zero CSS Vars Required):** Discovers visible DOM design roles on Tailwind, CSS-in-JS, or strict-CSP cross-origin pages (`[data-dcd]` fallback rules) at 60fps.
- **SPA Theme Watch:** A `MutationObserver` highlights **Refresh** on `Tokens` whenever theme classes/attributes or major DOM sections swap dynamically.

### 3. Format-Aware Element Inspector & Capture (`Element`)
- **Contextual Style Controls:** Edit **Layout** (`block` / `flex` / `inline-flex` / `grid`, alignment, gap), **Media** (`object-fit`, `aspect-ratio`, `src`/`alt`), **Vector SVG** (`fill`, `stroke`, `stroke-width`), **Typography & Inline Double-Click Copy Editing**, **Surface/Alpha/Gradients**, and **Interactive Attributes** (`href`, `placeholder`, `cursor`).
- **Group Selection & Sibling Propagation:** Use `Shift+Click` to multi-select elements, step up to parent elements (**Up**), pull in up to 12 matching visible siblings (**Siblings**), or toggle **Apply to all matching** across similar selectors / hashed CSS Module classes.
- **Single-Click Component Capture (`Capture`):** Copies clean snippets (`HTML+CSS`, `React+TW`, or `AI Prompt`) for a single element or selected group straight to the clipboard.

### 4. Visual Measurement & Embedded Mesurer
- **`Alt`+Hover Distance Overlays:** Hold `Alt` with an element selected to inspect pixel spacing pills between it and any hovered element (`#__dcd-measure-overlay`).
- **Embedded Toggle Measurer (`mesurer-bundle.js`):** Launches an isolated Shadow DOM build of [`ibelick/mesurer`](https://github.com/ibelick/mesurer) (with its Comments UI removed) directly from the dock header, with **unified chronological Undo (`Ctrl+Z` / Undo)** and **unified Reset** shared across Dock edits and Measurer guides.

### 5. Encrypted Local Site Mods (`Mods`)
- **Per-Origin Encrypted Persistence:** Save modified tokens, element overrides, and pinned notes locally via Web Crypto **AES-256-GCM** (random 96-bit IV per write + non-extractable 256-bit `CryptoKey` in IndexedDB `__dcd_vault_db`). Never writes plaintext styles to `localStorage` and refuses storage on insecure plain HTTP non-localhost origins.
- **Passphrase Lock & Controls:** Toggle optional **PBKDF2-SHA256** (250,000 iterations) passphrase locking, **Pause / Resume / Update / Clear** active site mods (`Active`, `Paused`, `Locked`, `Unsaved`, or `Blocked`), and auto-reapply overrides on SPA route transitions (`popstate` / `hashchange`).
- **Backup & Transfer (`.dcdmod.json`):** Export and import passphrase-encrypted `.dcdmod.json` files to back up or share site mods safely on disk.

### 6. Pinned Notes (`Notes`) & 4-Format Footer Export + Screenshots
- **Numbered Annotation Pins (`Note`):** Click any element to pin implementation instructions that compile directly into exported specs.
- **Split-Button 4-Format Export:** Switch between **AI Handoff (`.md`)**, **CSS code (`.css`)**, **Tailwind Hints (`@theme`)**, and **W3C DTCG JSON (`$value`)**.
- **Cropped DPR Component Screenshots:** Inside the Chromium extension (`chrome.tabs.captureVisibleTab`), clicking the footer export CTA with element(s) selected temporarily hides the dock and overlays, crops a `devicePixelRatio`-scaled PNG around the selection, and writes both PNG + text to your clipboard (falling back to downloading `dcd-component-<w>x<h>.png` + copying text if image clipboard write is unavailable).
- **Local Sync (`Sync to Code`):** Pushes edits to `127.0.0.1:4321` when connected to the local sync server (standalone browser extension sync is marked `Coming Soon`).

---

## Roadmap & Status

| Track | Status | Scope |
| :--- | :--- | :--- |
| **Redesign, Icons & Landing Page** | Shipped (`v4.0`) | High-density Shadow DOM dock, Viewport Caliper `16/32/48/128px` icons, Architectural Drafting Bench site (`index.html`). |
| **Chrome Web Store Extension** | Shipped (`v4.0.0`) | Approved MV3 listing (`activeTab` + `scripting`), privacy policy (`privacy.html`), zero-install Bookmarklet. |
| **Group Capture & Cropped Screenshots** | Shipped (`v4.1`) | `Shift+Click` group multi-select, `Siblings` / `Up`, `Capture` snippets, footer `captureVisibleTab` cropped PNG export, `900ms` hover-to-close logo. |
| **Embedded Mesurer & Unified Undo/Reset** | Shipped (`v4.1`) | `Alt`-hover pixel distances, Toggle Measurer (`mesurer-bundle.js` without Comments), unified chronological Undo & Reset. |
| **Encrypted Local Site Mods Vault** | Shipped (`v4.1`) | Web Crypto `AES-256-GCM` + `PBKDF2-SHA256` vault, `.dcdmod.json` backup/import, SPA route re-apply. |
| **CLI, Packer & Playwright Matrix** | Shipped (`v4.1`) | `npx design-control-dock` binary, zero-dep `scripts/pack-extension.mjs`, 9-case Playwright matrix (`tests/run-playwright.mjs`). |
| **Manual Web Store Release CI/CD** | Added | Release tags + `workflow_dispatch`-only GitHub Action ([`.github/workflows/release-webstore.yml`](./.github/workflows/release-webstore.yml)) using Chrome Web Store API v2. |
| **Upcoming / Collaborators Welcome** | Planned | Product Hunt launch, two-way extension `Sync to Code`, Finder & Boards (`v5` roadmap), Dependabot & CodeQL. |

Collaborators are welcome — see [CONTRIBUTION.md](./CONTRIBUTION.md) and the **[GitHub Project Board](https://github.com/users/npc-chris/projects/4)**.

---

## Install as a Chromium Extension

- **One-click Web Store install:** [Download Extension](https://chromewebstore.google.com/detail/abdnejdlnojlfpndkfceflinkleknjkn?utm_source=item-share-cb) (works across Chromium-based browsers).
- **Load unpacked from source:**
  1. Clone this repository (`git clone https://github.com/npc-chris/design-control-dock.git`).
  2. Run `npm run pack:extension` if you edited `dock.js` or `mesurer-bundle.js`.
  3. Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the `extension/` folder.
  4. Click the toolbar icon on any webpage, or press `Ctrl+Shift+D` (`Cmd+Shift+D` on Mac) to toggle the dock.

> **Zero-install trial:** Drag the **Bookmarklet** from [design-control-dock.vercel.app/#bookmarklet](https://design-control-dock.vercel.app/#bookmarklet) to your bookmarks bar to launch the dock on tabs that allow external scripts (strict-CSP sites require the Chromium extension).

---

## CLI & Local Two-Way File Sync

Launch the zero-dependency loopback sync server (`127.0.0.1:4321`) inside any project directory using Node.js `>= 20`:

```bash
npx design-control-dock
```

CLI options:
- `-p, --port <port>` — Loopback port on `127.0.0.1` (default `4321` or `$DOCK_PORT`)
- `-d, --dir <path>` — Target working directory (default: current directory)
- `-v, --version` — Print CLI version (`package.json`)
- `-h, --help` — Show help

When running directly against a project served on `http://127.0.0.1:4321`, clicking **Sync to Code** writes `tokens.json`, `tokens.css`, `overrides.css`, and `handoff.md`. When syncing from any *other* origin or port, `sync-server.mjs` isolates output into `captures/<hostname>-handoff.md` and `captures/<hostname>-patch.css` so your local tokens are never overwritten.

Or inject directly during local development:

```html
<script src="http://127.0.0.1:4321/dock.js" defer></script>
```

---

## Development, Testing & Releases

```bash
npm start            # Start sync-server.mjs locally on 127.0.0.1:4321
npm run check        # Run node --check across all runtime, extension, CLI, and test scripts
npm run pack:extension  # Sync dock.js + mesurer-bundle.js into extension/ and rebuild .zip
npm test             # Run the 9-case Playwright cross-framework matrix (requires playwright)
```

For release tagging, GitHub Releases, and the manual Chrome Web Store API v2 publishing workflow ([`.github/workflows/release-webstore.yml`](./.github/workflows/release-webstore.yml)), see **[RELEASING.md](./RELEASING.md)**.

---

## Security & Attribution

- **Security & Privacy:** Minimal `activeTab` + `scripting` MV3 permissions, zero remote telemetry, loopback-only sync, and local AES-256-GCM encrypted Mods storage. See [SECURITY.md](./SECURITY.md).
- **Third-Party Licenses:** Embedded `mesurer-bundle.js` (with Comments removed) and `Alt`-hover pixel distance overlays adapt [`ibelick/mesurer`](https://github.com/ibelick/mesurer) under the MIT License — full license text in [THIRD_PARTY_LICENSES.md](./THIRD_PARTY_LICENSES.md).

## License

[MIT](./LICENSE)
