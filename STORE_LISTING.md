# Chrome Web Store Listing & Submission Metadata

**Extension Name:** Design Control Dock  
**Store Item ID:** `abdnejdlnojlfpndkfceflinkleknjkn`  
**Version:** 4.1.0  
**Manifest Version:** 3  
**Package:** `design-control-dock-extension.zip`  
**Chrome Web Store URL:** [https://chromewebstore.google.com/detail/abdnejdlnojlfpndkfceflinkleknjkn?utm_source=item-share-cb](https://chromewebstore.google.com/detail/abdnejdlnojlfpndkfceflinkleknjkn?utm_source=item-share-cb)  
**Developer Console:** [https://chrome.google.com/webstore/devconsole](https://chrome.google.com/webstore/devconsole)  
**Live Landing Page:** [https://design-control-dock.vercel.app](https://design-control-dock.vercel.app)  
**Privacy Policy URL:** [https://design-control-dock.vercel.app/privacy.html](https://design-control-dock.vercel.app/privacy.html)  
**GitHub Repository:** [https://github.com/npc-chris/design-control-dock](https://github.com/npc-chris/design-control-dock)

---

## 1. Store Listing Tab

### Item Details
- **Title:** `Design Control Dock`
- **Summary (Short Description, max 132 chars):**  
  `Live CSS token & style inspector with AI handoff and clean code export.` (72 / 132 chars)

### Detailed Description (Markdown / Text):
```markdown
Design Control Dock is an in-browser styling workbench and design token inspector built for frontend engineers, product designers, and design system teams.

Tired of toggling back and forth between DevTools, design mockups, and AI prompts? Design Control Dock injects a high-density, non-destructive floating instrument dock into any webpage with a single click. Calibrate live CSS variables and computed styles in real time, leave visual pin notes on DOM elements, and export the resulting design diffs directly into your AI coding assistant or design tokens repository.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
KEY FEATURES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. LIVE CSS TOKEN CALIBRATION
• Automatically detects all CSS custom properties (--*) on :root and page stylesheets.
• Real-time color pickers with hex/rgb format switching, numeric sliders, and dimension scrubbers.
• Deduplicated token groupings with category badges (colors, dimensions, typography, spacing).
• Instant non-destructive preview with one-click individual token resets or master reset.

2. FORMAT-AWARE ELEMENT INSPECTOR
• Click "Pick" to inspect any DOM element on the page.
• Box Model Visualizer: Margin, border, padding, and content dimensions rendered with architectural precision.
• Layout Controls: Toggle flex/grid display, align-items, justify-content, and flex-direction.
• Typography Tweaking: Scrub font sizes, line heights, font weights, and letter spacing live.
• Inline Copy Editing: Double-click any text node while Pick is active to test realistic headline and label lengths in-situ.

3. 4-FORMAT DESIGN & AI EXPORT
Export your tweaks in the exact format your workflow demands:
• AI Handoff (Markdown + Diff): Structured system prompt context containing exact DOM selectors, before/after values, and design token references tailored for Claude, ChatGPT, Cursor, and Copilot.
• Scoped CSS Code: Clean CSS blocks formatted for immediate pasting into your stylesheet.
• Tailwind Hints: Suggested Tailwind v3/v4 utility classes mapped from computed changes.
• W3C DTCG JSON: Industry-standard Design Tokens Community Group format ($value / $type) ready for Style Dictionary and Figma token pipelines.

4. COLLABORATIVE PIN NOTES
• Click "Note" to drop numbered annotation pins on specific DOM elements.
• Record feedback, spacing adjustments, or implementation instructions.
• All notes automatically compile into the AI Handoff markdown export.

5. ARCHITECTURAL PERFORMANCE & PRIVACY
• 100% In-Memory Execution: Zero telemetry, zero analytics, zero external network requests.
• Non-Destructive: All changes live transiently in your active tab. Reload the page or click Reset to restore pristine state.
• Manifest V3 Compliant: No background timers or unnecessary host permissions.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
KEYBOARD SHORTCUTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
• Ctrl+Shift+D (Cmd+Shift+D on Mac): Minimize / Expand Dock
• Ctrl+Z (Cmd+Z on Mac): Undo last styling tweak
• Esc: Dismiss dropdown menus and inspectors

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PRIVACY & PERMISSIONS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Design Control Dock is strictly local-only and open source under the MIT License:
• activeTab: Granted only when you click the extension icon to display the workbench.
• scripting: Used exclusively to inject dock.js into the current tab on demand.
• No browsing history, keystrokes, personal data, or cookies are ever collected, stored, or transmitted.
```

### Category & Language
- **Category:** `Developer Tools`
- **Language:** `English`

---

## 2. Graphic Assets

All required assets have been generated and formatted to exact Chrome Web Store specifications:

| Asset | Dimensions | File Location | Purpose |
| :--- | :--- | :--- | :--- |
| **Store Icon** | 128×128 PNG | `store-assets/icon-128.png` | Main store listing icon |
| **Screenshot 1** | 1280×800 PNG | `store-assets/screenshot-1-overview.png` | Live token calibration & drafting bench overview |
| **Screenshot 2** | 1280×800 PNG | `store-assets/screenshot-2-element-inspector.png` | Format-aware element & typography inspector |
| **Screenshot 3** | 1280×800 PNG | `store-assets/screenshot-3-export-formats.png` | 4-Format Export dropdown & AI Handoff |
| **Screenshot 4** | 1280×800 PNG | `store-assets/screenshot-4-notes-annotations.png` | DOM pin notes & specimen review |
| **Small Promo Tile** | 440×280 PNG | `store-assets/promo-small-440x280.png` | Chrome Web Store search card tile |

---

## 3. Privacy & Justifications Tab

### Single Purpose Description
> `Design Control Dock is a developer and designer tool that allows users to inspect, calibrate, and live-tweak CSS variables, computed tokens, and DOM styles directly on any webpage, and export the resulting design diffs as AI handoff Markdown, CSS, Tailwind hints, or W3C DTCG JSON.`

### Permission Justifications

#### `activeTab`
> `Requested solely to access the active tab's Document Object Model (DOM) when the user explicitly clicks the extension toolbar icon, enabling the floating control dock overlay. Access is strictly scoped to the user-invoked tab and terminates immediately upon closing or refreshing the tab.`

#### `scripting`
> `Used exclusively to execute the self-contained dock user interface (dock.js) in the context of the user-invoked active tab when the user clicks the extension action icon. No external or remote code is loaded or executed.`

### Host Permissions
- None requested (`<all_urls>` is intentionally omitted).

### Data Usage Declarations
- **Does this extension collect or transmit user data?** `No`
- **Personally identifiable information:** Unchecked
- **Health information:** Unchecked
- **Financial and payment information:** Unchecked
- **Authentication information:** Unchecked
- **Personal communications:** Unchecked
- **Location:** Unchecked
- **Web history:** Unchecked
- **User activity:** Unchecked
- **Website content:** Unchecked

### Policy Compliance Certifications
- [x] I confirm that I comply with the Developer Program Policies.
- [x] I certify that this item does not sell user data.
- [x] I certify that this item does not use or transfer user data for purposes unrelated to the item's single purpose.
- [x] I certify that this item does not use or transfer user data to determine creditworthiness or for lending purposes.

### Privacy Policy Link
`https://design-control-dock.vercel.app/privacy.html`

---

## 4. Distribution Tab

- **Visibility:** `Public` (or `Unlisted` if conducting private beta testing)
- **Geographic distribution:** `All regions`
- **Pricing:** `Free`
