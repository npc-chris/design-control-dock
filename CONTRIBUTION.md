# Contributing to Design Control Dock

Thank you for helping build **Design Control Dock**! Whether you are tackling Chromium Web Store polish, Pluck-style deep component extraction, Mesurer-inspired `Alt`-distance overlays, or cross-framework tests, this guide covers everything you need to contribute cleanly.

See the live roadmap and open tasks on the **[GitHub Project Board](https://github.com/users/npc-chris/projects/4)** (filter by `good first issue` or `help wanted`).

---

## Repository Layout

| Path | Purpose |
| :--- | :--- |
| `dock.js` | Core Shadow DOM dock, 3-source token engine, element inspector, and exporters. |
| `extension/dock.js` | Extension copy of `dock.js` (must remain identical to root `dock.js`). |
| `extension/manifest.json` | Manifest V3 extension config (`activeTab` + `scripting` only). |
| `extension/background.js` | Toolbar click injector + restricted-tab guards. |
| `sync-server.mjs` | Zero-dependency local HTTP sync server (`127.0.0.1:4321`). |
| `index.html` | Interactive landing page & live playground (deployed to Vercel). |
| `tokens.json` / `tokens.css` | Curated baseline design tokens for the demo/landing page. |
| `design-control-dock-extension.zip` | Packaged archive of `extension/` for direct download. |

---

## Local Development Setup

**Prerequisites:** Node.js `>= 20` (zero npm dependencies are required to run the server or dock).

```bash
git clone https://github.com/npc-chris/design-control-dock.git
cd design-control-dock
node sync-server.mjs
```

Open `http://127.0.0.1:4321` in any Chromium-based browser.

### Testing the Chromium Extension Locally
1. Open your Chromium extensions page (`chrome://extensions`) and enable **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder.
3. After editing `dock.js`, copy it to `extension/dock.js` and click **Reload** on the extension card in your extensions page.

---

## Contributor Rules & Checklist

Before opening a pull request:

1. **Keep `dock.js` and `extension/dock.js` in sync:**
   ```powershell
   # Windows PowerShell
   Copy-Item .\dock.js .\extension\dock.js -Force
   Compress-Archive -Path .\extension -DestinationPath .\design-control-dock-extension.zip -Force
   ```
   ```bash
   # macOS / Linux
   cp dock.js extension/dock.js
   zip -r design-control-dock-extension.zip extension/
   ```
2. **Validate JavaScript syntax with zero errors:**
   ```bash
   node --check dock.js
   node --check extension/dock.js
   node --check extension/background.js
   node --check sync-server.mjs
   ```
3. **Preserve zero-dependency runtime & strict MV3 permissions:**
   - Do not add build steps or runtime npm dependencies to `dock.js` or `sync-server.mjs`.
   - Do not add `<all_urls>` or broad host permissions to `extension/manifest.json` (`activeTab` + `scripting` only).
4. **Verify Shadow DOM & CSP safety:**
   - Test on both `http://127.0.0.1:4321` and a strict CSP public site (such as `https://www.notion.com/`).
   - Ensure `Reset` cleanly strips `[data-dcd]` attributes, restores original inline `style` / `contenteditable` / text nodes, and removes overlays.
5. **Open-source attribution:**
   - When adapting MIT-licensed helpers or patterns (e.g., distance overlays inspired by [`ibelick/mesurer`](https://github.com/ibelick/mesurer)), include proper MIT attribution in the PR and header/license notice.

---

## Priority Areas Looking for Collaborators

- **Chromium Web Store Launch:** Extension icons (`16/48/128px`), store screenshots, and a 1-click Bookmarklet on the landing page.
- **Pluck-Style Deep Capture:** Subtree CSS pruning, `Shift+Click` group selection, and `chrome.tabs.captureVisibleTab` cropped snapshots.
- **Mesurer-Inspired Overlays:** `Alt`-hover pixel spacing lines and toggleable alignment grid guides.
- **CLI & Framework Coverage:** `npx design-control-dock` binary wrapper and Playwright verification across Tailwind v4, Next.js, and SPAs.

---

## Security & Code of Conduct

- Never commit secrets, tokens, or local `captures/` / `handoff.md` artifacts.
- Report security issues privately via our [Security Policy](./SECURITY.md) rather than opening a public issue.
