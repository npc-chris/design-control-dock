# Design Control Dock

An architectural browser instrument, live 3-source token engine, and 4-format AI code handoff dock—available as a **zero-dependency drop-in script + local sync server** and a **Chrome / Perplexity Comet MV3 extension**.

**Live Interactive Landing Page:** https://design-control-dock.vercel.app

## Features

- **Unified 3-Source Token Engine:**
  - **Local Server Tokens (`tokens.json`):** Edit design tokens live and sync directly back to `tokens.css`, `overrides.css`, and `handoff.md`.
  - **Active Consumer-Ranked CSS Variables:** Parses nested CSS rules, `@media`/`@supports` branches, `@property` hints, and non-`:root` theme scopes (`[data-theme]`, `body`, etc.), ranking variables by live DOM usage and hiding unused noise vars.
  - **Computed Live Tokens (Zero CSS Vars Required):** Scans visible DOM roles on Tailwind, CSS-in-JS, or plain HTML sites and mutates matching elements at 60fps via lazy `[data-dcd]` rules.
- **Multi-Format Element Inspector (`Pick`):**
  - Context-aware controls for **Layout** (`block` / `flex` / `inline-flex` / `grid`, alignment, gap), **Media** (`object-fit`, `aspect-ratio`, `src`/`alt`), **Vector SVG** (`fill`, `stroke`, `stroke-width`), **Typography & Mixed Inline Copy**, **Surface/Alpha/Gradients**, and **Interactive Attributes** (`href`, `placeholder`, `cursor`).
  - **Apply to all matching** checkbox to propagate edits across similar components.
- **Figma-Caliber Controls:** 28px drag-scrubbable cells with zero-origin bipolar bars, 3px hairline range sliders, and single-line checkerboard color capsules in an Anodized Carbon + Signal Vermilion chassis.
- **Deterministic Reset & Coalesced Undo:** Snapshot `Map` restores original inline styles, attributes, text nodes, and `[data-dcd]` tags cleanly; `gestureSeq` coalesces slider drags into single `Ctrl+Z` / Undo steps.
- **Pinned Notes (`Note`) & 4 Export Formats:** Drop numbered instruction pins on elements and export as **AI Handoff (MD + Diff)**, **CSS Patch (`.css`)**, **Tailwind Hints**, or **W3C DTCG JSON**.

---

## Install as a Chrome / Perplexity Comet Extension

1. Clone this repository (or download `design-control-dock-extension.zip` from https://design-control-dock.vercel.app).
2. Open `chrome://extensions` in Chrome or Perplexity Comet.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select the `extension/` folder.
5. Pin **Design Control Dock** to your toolbar and click it on any webpage!

---

## Run Locally with Two-Way File Sync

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

## License

MIT
