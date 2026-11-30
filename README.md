# Design Control Dock

> **Live Interactive Demo:** https://design-control-dock.vercel.app  
> **Project Roadmap & Collaborator Board:** [GitHub Projects](https://github.com/users/npc-chris/projects/4)

A zero-dependency, framework-agnostic floating design inspector, live token engine, and AI handoff dock for any webpage—packaged as both a **drop-in script + local sync server** and an **unpacked Chromium Extension (MV3)** preparing for Chromium Web Store & Product Hunt launch.

---

## Features

- **Unified 3-Source Token Engine:**
  - **Local Server Tokens (`tokens.json`):** Edit design tokens live and sync directly back to `tokens.css`, `overrides.css`, and `handoff.md`.
  - **Active Consumer-Ranked CSS Variables:** Parses nested CSS rules, `@media`/`@supports` branches, `@property` hints, and non-`:root` theme scopes (`[data-theme]`, `body`, etc.), ranking variables by live DOM usage and hiding unused noise vars.
  - **Computed Live Tokens (Zero CSS Vars Required):** Scans visible DOM roles on Tailwind, CSS-in-JS, or plain HTML sites and mutates matching elements at 60fps via lazy `[data-dcd]` rules.
- **Multi-Format Element Inspector (`Pick`):**
  - Context-aware controls for **Layout** (`block` / `flex` / `inline-flex` / `grid`, alignment, gap), **Media** (`object-fit`, `aspect-ratio`, `src`/`alt`), **Vector SVG** (`fill`, `stroke`, `stroke-width`), **Typography & Mixed Inline Copy**, **Surface/Alpha/Gradients**, and **Interactive Attributes** (`href`, `placeholder`, `cursor`).
  - **Apply to all matching** checkbox to propagate edits across similar components.
- **Figma-Caliber Controls:** 28px drag-scrubbable cells with zero-origin bipolar bars, 3px hairline range sliders, and single-line checkerboard color capsules.
- **Deterministic Reset & Coalesced Undo:** Snapshot `Map` restores original inline styles, attributes, text nodes, and `[data-dcd]` tags cleanly; `gestureSeq` coalesces slider drags into single `Ctrl+Z` / Undo steps.
- **Pinned Notes (`Note`) & 4 Export Formats:** Drop numbered instruction pins on elements and export as **AI Handoff (MD + Diff)**, **CSS Patch (`.css`)**, **Tailwind Hints**, or **W3C DTCG JSON**.
- **Encrypted Local Site Mods (`Mods`):** Persist per-origin tokens, element overrides, and notes locally on your device using Web Crypto **AES-256-GCM** (non-extractable IndexedDB key) or **PBKDF2-SHA256** passphrase lock, with encrypted `.dcdmod.json` file export/import and zero server storage.

---

## Roadmap & How to Contribute

We're actively preparing **Design Control Dock** for its **Chromium Web Store** release and **Product Hunt** launch. Collaborators are welcome—check out [CONTRIBUTION.md](./CONTRIBUTION.md) and our **[GitHub Project Board](https://github.com/users/npc-chris/projects/4)**!

| Track | Status | Planned Scope |
| :--- | :--- | :--- |
| **Redesign & Branding** | In Progress | Custom dock color palette & `16/48/128px` toolbar icons, major landing page overhaul, 30s demo video. |
| **Chromium Web Store Launch** | Next | Store listing screenshots/privacy policy, automated extension `.zip` sync, 1-click Bookmarklet trial. |
| **Pluck-Style Deep Capture** | Planned | Deep subtree CSS pruning, `Shift+Click` group multi-select, cropped `captureVisibleTab` screenshots. |
| **Mesurer-Inspired Overlays** | Planned | `Alt`-hover pixel distance overlays & grid rulers inspired by [`ibelick/mesurer`](https://github.com/ibelick/mesurer) (MIT). |
| **DX & Security Automation** | Planned / Deferred | `npx design-control-dock` CLI, expanded Playwright suite; Dependabot & CodeQL GitHub Actions (deferred). |

---

## Install as a Chromium Extension

- **One-click Web Store install:** [Download Extension](https://chromewebstore.google.com/detail/abdnejdlnojlfpndkfceflinkleknjkn?utm_source=item-share-cb) (Chromium browsers).
- **Build from source:**
  1. Clone this repository (`git clone https://github.com/npc-chris/design-control-dock.git`).
  2. Open your Chromium extensions page (`chrome://extensions`) and enable **Developer mode** (top right).
  3. Click **Load unpacked** and select the `extension/` folder.
  4. Pin **Design Control Dock** to your toolbar and click it on any webpage (or press `Ctrl+Shift+D`).

> **Zero-install trial:** Drag the **Bookmarklet** from [design-control-dock.vercel.app/#bookmarklet](https://design-control-dock.vercel.app/#bookmarklet) to your bookmarks bar to launch the dock on tabs that allow external scripts (strict-CSP sites require the Chromium extension).

---

## Run Locally with Two-Way File Sync

Launch the local sync bridge in any project directory without cloning:

```bash
npx design-control-dock
```

Or run directly from source:

```bash
git clone https://github.com/npc-chris/design-control-dock.git
cd design-control-dock
node sync-server.mjs
```

Open `http://127.0.0.1:4321` in your browser. Clicking **Sync to Code** writes:
- `tokens.json` & `tokens.css` (updated CSS custom properties)
- `overrides.css` (element-level CSS rules)
- `handoff.md` (AI-ready diff + pinned notes)

When syncing from any *other* origin or public website, `sync-server.mjs` isolates files under `captures/<hostname>-handoff.md` and `captures/<hostname>-patch.css` so your local `tokens.json` is never overwritten.

## Drop into Any Project

```html
<script src="http://127.0.0.1:4321/dock.js" defer></script>
```

Toggle the dock anytime with `Ctrl+Shift+D` (`Cmd+Shift+D` on Mac).

---

## Security & Attribution

- **Security & Privacy:** Uses minimal `activeTab` + `scripting` MV3 permissions with zero remote telemetry and loopback-only sync. See [SECURITY.md](./SECURITY.md) for our threat model and private vulnerability reporting.
- **Open-Source Attribution:** Visual measurement/QA workflows (`Alt`-hover pixel distance overlays and alignment guides) draw inspiration from [`ibelick/mesurer`](https://github.com/ibelick/mesurer) (MIT License, Copyright (c) Julien Thibeaut / ibelick) and Pluck-style DOM capture patterns.

## License

[MIT](./LICENSE)
