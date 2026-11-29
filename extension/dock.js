/**
 * Design Control Dock v4
 * - Anodized Carbon UI, Figma-style 28px scrub pills, 3px hairline range sliders, single-line checkerboard color capsules
 * - Unified 3-Source Token Engine: Server (tokens.json) + Active Consumer-Ranked CSS Vars + 60fps Computed Live Tokens
 * - Multi-format Element Inspector (Layout, Typography, Media, Vector SVG, Interactive, Surface)
 * - Snapshot Reset, gestureSeq Coalesced Undo, 4 Export Formats & PNA-safe Sync
 * - Alt-hover pixel distance overlays inspired by ibelick/mesurer (MIT License, Copyright (c) Julien Thibeaut / ibelick)
 */
(() => {
  if (window.__DESIGN_DOCK_MOUNTED__) {
    window.dispatchEvent(new CustomEvent("design-dock:toggle"));
    return;
  }
  window.__DESIGN_DOCK_MOUNTED__ = true;

  const readPageMeta = (name, dataAttr) => {
    const m = document.querySelector(`meta[name="${name}"]`)?.getAttribute("content");
    return m || document.documentElement.dataset[dataAttr] || "";
  };
  const explicitScriptSrc = (() => {
    try { return document.currentScript?.src || document.querySelector('script[src*="dock.js"]')?.src || ""; } catch { return ""; }
  })();
  const explicitTokensUrl = window.__DESIGN_DOCK_TOKENS_URL__ || readPageMeta("design-dock-tokens-url", "designDockTokensUrl");
  const explicitSyncUrl = window.__DESIGN_DOCK_SYNC_URL__ || readPageMeta("design-dock-sync-url", "designDockSyncUrl");
  const SCRIPT_ORIGIN = (() => {
    try { return explicitScriptSrc ? new URL(explicitScriptSrc).origin : ""; } catch { return ""; }
  })() || "http://127.0.0.1:4321";
  const HAS_EXPLICIT_ORIGIN = Boolean(explicitScriptSrc || explicitTokensUrl);
  const SYNC_ENDPOINT = explicitSyncUrl || `${SCRIPT_ORIGIN}/api/sync`;
  const TOKENS_ENDPOINT = explicitTokensUrl || `${SCRIPT_ORIGIN}/api/tokens`;

  const CATEGORY_ORDER = ["colors", "typography", "spacing", "radius", "borders", "layout", "effects", "other"];
  const CATEGORY_LABELS = {
    colors: "Colors", typography: "Type", spacing: "Spacing", radius: "Radius",
    borders: "Borders", layout: "Layout", effects: "Effects", other: "Other",
  };
  const VOID_OR_REPLACED = new Set(["INPUT", "TEXTAREA", "SELECT", "IMG", "VIDEO", "CANVAS", "IFRAME", "BR", "HR"]);
  const TEXT_INPUT_TYPES = new Set(["text", "search", "url", "tel", "email", "password", "number"]);
  const SHADOW_PRESETS = [
    { id: "none", label: "None", css: "none" },
    { id: "sm", label: "SM", css: "0 1px 3px rgba(0, 0, 0, 0.25)" },
    { id: "md", label: "MD", css: "0 6px 16px rgba(0, 0, 0, 0.35)" },
    { id: "lg", label: "LG", css: "0 16px 36px rgba(0, 0, 0, 0.45)" },
    { id: "glow", label: "Glow", css: "0 0 0 3px rgba(240, 90, 43, 0.35)" },
  ];

  // SVG Icons (crisp 12-14px strokes + custom 24x24 micro-grid brand mark)
  const SVG = {
    logo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="0.75" y="0.75" width="22.5" height="22.5" rx="6" fill="#0C0D10" stroke="#2B2A27" stroke-width="1.5"/><path d="M4.5 16.5V7.5A3 3 0 0 1 7.5 4.5H16.5" stroke="#8E8B82" stroke-width="3" stroke-linecap="round"/><path fill-rule="evenodd" clip-rule="evenodd" d="M12 9H18A3 3 0 0 1 21 12V18A3 3 0 0 1 18 21H12A3 3 0 0 1 9 18V12A3 3 0 0 1 12 9ZM13.5 12A1.5 1.5 0 0 0 12 13.5V16.5A1.5 1.5 0 0 0 13.5 18H16.5A1.5 1.5 0 0 0 18 16.5V13.5A1.5 1.5 0 0 0 16.5 12H13.5Z" fill="#F4F2EC"/><rect x="13.5" y="13.5" width="3" height="3" rx="1.5" fill="#F05A2B"/></svg>`,
    pick: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 2l4.5 11 2-4.5L14 6.5 3 2z"/></svg>`,
    note: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h10v7H6.5L3 13V3z"/></svg>`,
    undo: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4L2 7l3 3"/><path d="M2.5 7H10a4 4 0 0 1 0 8H8"/></svg>`,
    reset: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 8a5.5 5.5 0 1 0 1.4-3.7L2.5 6"/><path d="M2.5 2.5V6H6"/></svg>`,
    collapse: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3.5 5.5L8 10l4.5-4.5"/></svg>`,
    expand: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3.5 10.5L8 6l4.5 4.5"/></svg>`,
    check: `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.2l2.3 2.3L9.5 3.5"/></svg>`,
    search: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg>`,
    chev: `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4.5l3 3 3-3"/></svg>`,
    rescan: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M13.5 8a5.5 5.5 0 0 1-9.4 3.9M2.5 8a5.5 5.5 0 0 1 9.4-3.9"/><path d="M12 1.5v3h-3M4 14.5v-3h3"/></svg>`,
    transp: `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="6" cy="6" r="4.3"/><path d="M3 9l6-6"/></svg>`,
    parent: `<svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9.5V2.5M3 5.5l3-3 3 3"/></svg>`,
    ruler: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 10.5L10.5 2.5L13.5 5.5L5.5 13.5L2.5 10.5Z"/><path d="M5.5 7.5L7 9M8 5L9.5 6.5"/></svg>`,
    close: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>`,
    shield: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2L3 4.2V7.8C3 11.1 5.1 13.7 8 14.5C10.9 13.7 13 11.1 13 7.8V4.2L8 2Z"/></svg>`,
    lock: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/></svg>`,
    key: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="8.5" r="2.5"/><path d="M7.8 8.5H14M12 8.5v2.2M14 8.5v1.6"/></svg>`,
  };

  const state = {
    tab: "tokens",       // "tokens" | "element" | "comments"
    mode: "idle",        // "idle" | "pick" | "comment"
    tokenFilter: "",
    activePill: "all",   // "all" | "modified" | category
    showUnusedVars: false,
    rescanDirty: false,
    exportFormat: "ai-handoff",
    captureFormat: "html-css",
    selectedEl: null,
    selectedEls: [],
    hoveredEl: null,
    altPressed: false,
    mesurerOpen: false,
    closed: false,
    modVault: { status: "none", mode: "device", updatedAt: null, payload: null, error: "" },
    modPassExpanded: false,
    modTransferExpanded: false,
    tokens: {},
    initialTokens: {},
    fromServer: false,
    collapsedGroups: new Set(),
    expandedShowAll: new Set(),
    collapsedElSections: new Set(),
    elementSnapshots: new Map(), // Element -> snapshot
    elementOverrides: new Map(), // selector -> { styles, text, attrs, applyAll }
    activeComputed: new Map(),   // shortId -> { meta, varRule, targetRule }
    computedIdSeq: 0,
    internalMutationDepth: 0,
    comments: [],
    nextCommentId: 1,
    undoStack: [],
    gestureSeq: 0,
    activeDrag: false,
    activeInlineEdit: null,
  };

  // --- Utilities ---
  const escHtml = (s) => String(s ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  const toKebab = (prop) => prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
  const toCamel = (prop) => prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = 1;
  colorCanvas.height = 1;
  const colorCtx = colorCanvas.getContext("2d", { willReadFrequently: true });

  const parseColorInfo = (val) => {
    const s = String(val || "").trim();
    if (!s || s === "none" || s === "transparent" || /^url\(/i.test(s)) {
      return { isColor: s === "transparent", transparent: true, hex: "#000000", alpha: 0, raw: s, norm: "transparent" };
    }
    const isCssCol = typeof CSS !== "undefined" && CSS.supports ? CSS.supports("color", s) : /^#|^rgb|^hsl/i.test(s);
    if (!isCssCol) return { isColor: false, transparent: false, hex: "#000000", alpha: 1, raw: s, norm: s };

    if (/^#[0-9a-f]{6}$/i.test(s)) {
      const hex = s.toLowerCase();
      return { isColor: true, transparent: false, hex, alpha: 1, raw: s, norm: hex };
    }
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      const hex = "#" + s.slice(1).split("").map((c) => c + c).join("").toLowerCase();
      return { isColor: true, transparent: false, hex, alpha: 1, raw: s, norm: hex };
    }
    if (/^#[0-9a-f]{8}$/i.test(s)) {
      const alpha = Math.round((parseInt(s.slice(7, 9), 16) / 255) * 100) / 100;
      const hex = s.slice(0, 7).toLowerCase();
      return { isColor: true, transparent: alpha === 0, hex, alpha, raw: s, norm: alpha >= 0.99 ? hex : hexWithAlpha(hex, alpha) };
    }

    const rgbaComma = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (rgbaComma) {
      const alpha = rgbaComma[4] !== undefined ? Math.round(parseFloat(rgbaComma[4]) * 100) / 100 : 1;
      const hex = "#" + [rgbaComma[1], rgbaComma[2], rgbaComma[3]].map((n) => Number(n).toString(16).padStart(2, "0")).join("");
      return { isColor: true, transparent: alpha === 0, hex, alpha, raw: s, norm: alpha >= 0.99 ? hex : hexWithAlpha(hex, alpha) };
    }

    if (colorCtx) {
      colorCtx.clearRect(0, 0, 1, 1);
      colorCtx.fillStyle = "rgba(0,0,0,0)";
      colorCtx.fillStyle = s;
      colorCtx.fillRect(0, 0, 1, 1);
      const [pr, pg, pb, a] = colorCtx.getImageData(0, 0, 1, 1).data;
      if (a === 0) return { isColor: true, transparent: true, hex: "#000000", alpha: 0, raw: s, norm: "transparent" };
      // Un-premultiply 8-bit canvas alpha
      const r = a < 255 ? Math.min(255, Math.round((pr * 255) / a)) : pr;
      const g = a < 255 ? Math.min(255, Math.round((pg * 255) / a)) : pg;
      const b = a < 255 ? Math.min(255, Math.round((pb * 255) / a)) : pb;
      const hex = "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
      const alpha = Math.round((a / 255) * 100) / 100;
      return { isColor: true, transparent: false, hex, alpha, raw: s, norm: alpha >= 0.99 ? hex : hexWithAlpha(hex, alpha) };
    }
    return { isColor: false, transparent: false, hex: "#000000", alpha: 1, raw: s, norm: s };
  };

  function hexWithAlpha(hex, alpha) {
    const a = Math.max(0, Math.min(1, Number(alpha)));
    if (a >= 0.999) return hex;
    const h = hex.replace("#", "");
    const r = parseInt(h.slice(0, 2), 16) || 0;
    const g = parseInt(h.slice(2, 4), 16) || 0;
    const b = parseInt(h.slice(4, 6), 16) || 0;
    return `rgba(${r}, ${g}, ${b}, ${Math.round(a * 100) / 100})`;
  }

  const rgbTripletToHex = (triplet) => {
    const parts = triplet.trim().split(/\s+/).map(Number);
    if (parts.length < 3 || parts.some(Number.isNaN)) return null;
    return "#" + parts.slice(0, 3).map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0")).join("");
  };
  const hexToRgbTriplet = (hex) => {
    const h = hex.replace("#", "");
    return `${parseInt(h.slice(0, 2), 16)} ${parseInt(h.slice(2, 4), 16)} ${parseInt(h.slice(4, 6), 16)}`;
  };

  const parseNumeric = (val) => {
    const m = String(val).trim().match(/^(-?\d*\.?\d+)(px|rem|em|%|vw|vh|dvh|svh|lvh|vmin|vmax|ms|s|deg|ch)?$/);
    if (!m) return null;
    return { num: parseFloat(m[1]), unit: m[2] || "" };
  };

  const getUniqueSelector = (el) => {
    if (!el || el === document.body) return "body";
    if (el.id) return `#${CSS.escape(el.id)}`;
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && cur !== document.body) {
      let sel = cur.tagName.toLowerCase();
      if (cur.classList.length) {
        sel += "." + Array.from(cur.classList).slice(0, 2).map((c) => CSS.escape(c)).join(".");
      }
      const siblings = cur.parentElement ? Array.from(cur.parentElement.children).filter((s) => s.tagName === cur.tagName) : [];
      if (siblings.length > 1) sel += `:nth-of-type(${siblings.indexOf(cur) + 1})`;
      parts.unshift(sel);
      cur = cur.parentElement;
      if (parts.length >= 3) break;
    }
    return parts.join(" > ");
  };

  const getBroadSelector = (el) => {
    if (!el || el === document.body) return "body";
    const tag = el.tagName.toLowerCase();
    const cls = Array.from(el.classList).filter((c) => !c.startsWith("__")).slice(0, 2);
    return cls.length ? `${tag}.${cls.map((c) => CSS.escape(c)).join(".")}` : tag;
  };

  const getDirectNonEmptyTextNodes = (el) =>
    Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.nodeValue.trim().length > 0);

  // =========================================================
  // UNIFIED TOKEN ENGINE (CSS Vars + Computed Live Tokens)
  // =========================================================
  const ensureLiveStyleSheet = (id) => {
    let el = document.getElementById(id);
    if (!el) {
      state.internalMutationDepth++;
      try {
        el = document.createElement("style");
        el.id = id;
        document.documentElement.appendChild(el);
      } finally {
        state.internalMutationDepth--;
      }
    }
    return el.sheet;
  };

  const categorizeToken = (prop, rawVal, parsed) => {
    const p = prop.toLowerCase();
    const col = parseColorInfo(rawVal);
    if (col.isColor && !col.transparent) return "colors";
    if (/^#[0-9a-f]{3,8}$|^rgb|^hsl|^oklch|^lab|^color\(/i.test(rawVal)) return "colors";
    if (/radius|rounded|corner/.test(p)) return "radius";
    if (/font|text|line-height|letter-spacing|leading|tracking/.test(p)) return "typography";
    if (/border|stroke|outline/.test(p)) return "borders";
    if (/space|spacing|gap|pad|margin|inset/.test(p)) return "spacing";
    if (/width|height|size|container|breakpoint|z-index/.test(p)) return "layout";
    if (/shadow|opacity|blur|duration|ease|scale|delay/.test(p)) return "effects";
    if (parsed && (parsed.unit === "ms" || parsed.unit === "s")) return "effects";
    return "other";
  };

  const computeBounds = (prop, category, parsed) => {
    const p = prop.toLowerCase();
    const n = parsed.num;
    const u = parsed.unit;
    if (/font-weight|weight/.test(p) && u === "") return { min: 100, max: 900, step: 100 };
    if (/opacity/.test(p) && u === "") return { min: 0, max: 1, step: 0.05 };
    if (/z-index/.test(p) && u === "") return { min: Math.min(0, n), max: Math.max(100, n * 2), step: 1 };
    if (/line-height|leading/.test(p) && u === "") return { min: 0.8, max: Math.max(2.5, n * 1.5), step: 0.05 };
    if (u === "rem" || u === "em") return { min: Math.min(0, n), max: Math.max(8, Math.ceil(Math.abs(n) * 2.5)), step: 0.05 };
    if (u === "s") return { min: 0, max: Math.max(2, Math.ceil(n * 3)), step: 0.05 };
    if (u === "ms") return { min: 0, max: Math.max(1000, n * 2), step: 25 };
    if (u === "deg") return { min: Math.min(-360, n), max: 360, step: 5 };
    if (u === "") return { min: Math.min(0, n), max: Math.max(48, Math.ceil(Math.abs(n) * 2)), step: 1 };
    return { min: Math.min(0, n), max: Math.max(64, Math.ceil(Math.abs(n) * 2)), step: 1 };
  };

  const extractVarRefs = (valStr) => {
    const refs = [];
    const re = /--[a-zA-Z0-9_-]+/g;
    let m;
    while ((m = re.exec(valStr))) refs.push(m[0]);
    return refs;
  };

  const propVisualWeight = (cssProp) => {
    const p = cssProp.toLowerCase();
    if (/^(color|background|background-color|font-size|font-family|border-radius|padding|gap|box-shadow)/.test(p)) return 3.0;
    if (/^(line-height|font-weight|margin|border|fill|stroke)/.test(p)) return 1.5;
    return 0.5;
  };

  const canSelectorMatchDom = (sel, domIndex) => {
    if (!sel || sel === ":root" || sel === "html" || sel === "body" || sel === "*") return true;
    const parts = sel.split(",");
    for (const part of parts) {
      const s = part.trim();
      if (!s) continue;
      let ok = true;
      const classes = s.match(/\.[a-zA-Z0-9_\\:-]+/g);
      if (classes) {
        for (const c of classes) {
          const clean = c.slice(1).replace(/\\/g, "");
          if (!domIndex.classes.has(clean)) { ok = false; break; }
        }
      }
      if (!ok) continue;
      const ids = s.match(/#[a-zA-Z0-9_-]+/g);
      if (ids) {
        for (const id of ids) {
          if (!domIndex.ids.has(id.slice(1))) { ok = false; break; }
        }
      }
      if (ok) return true;
    }
    return false;
  };

  const scanUnifiedTokens = () => {
    // 1. Single-pass DOM walk (no layout reads) for Computed Tokens + domIndex
    const domIndex = { classes: new Set(), ids: new Set() };
    const buckets = new Map(); // bucketKey -> { cssProp, category, normVal, displayVal, unit, num, count, weight, refs: WeakRef[], selectors: Map<string, number>, roleHints: Set }

    const addBucket = (cssProp, category, normVal, extra) => {
      const key = `${cssProp}::${normVal}`;
      let b = buckets.get(key);
      if (!b) {
        b = {
          cssProp, category, normVal,
          displayVal: extra.displayVal ?? normVal,
          unit: extra.unit ?? "",
          num: extra.num,
          count: 0, weight: 0,
          refs: [],
          selectors: new Map(),
          roleHints: new Set(),
        };
        buckets.set(key, b);
      }
      b.count++;
      b.weight += extra.boost || 1;
      if (b.refs.length < 250) b.refs.push(new WeakRef(extra.el));
      const broad = getBroadSelector(extra.el);
      b.selectors.set(broad, (b.selectors.get(broad) || 0) + 1);
      const tag = extra.el.tagName.toLowerCase();
      if (/^(h1|h2|h3|button|a|body)$/.test(tag) || /card|btn|badge|title/i.test(extra.el.className?.toString() || "")) {
        b.roleHints.add(tag === "a" ? "link" : tag);
      }
    };

    const inspectElForComputed = (el, cs) => {
      const tag = el.tagName;
      const isTextOwner = getDirectNonEmptyTextNodes(el).length > 0 || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      const roleBoost = /^(H1|H2|H3|BUTTON|BODY)$/.test(tag) ? 4 : /^(A|P|H4|ARTICLE)$/.test(tag) ? 2 : 1;

      // Surface Fill
      const bg = parseColorInfo(cs.backgroundColor);
      if (bg.isColor && !bg.transparent && cs.backgroundImage === "none") {
        addBucket("background-color", "colors", bg.norm, { el, boost: roleBoost + (tag === "BODY" ? 10 : 0) });
      }

      // Direct Text Owner: Color, Size, LineHeight
      if (isTextOwner && cs.visibility !== "hidden" && cs.opacity !== "0") {
        const tc = parseColorInfo(cs.color);
        if (tc.isColor && !tc.transparent) {
          addBucket("color", "colors", tc.norm, { el, boost: roleBoost });
        }
        const fs = Math.round(parseFloat(cs.fontSize) || 0);
        if (fs >= 10 && fs <= 96) {
          addBucket("font-size", "typography", `${fs}px`, { el, num: fs, unit: "px", displayVal: fs, boost: roleBoost });
        }
      }

      // Visible Borders
      const bw = Math.round((parseFloat(cs.borderTopWidth) || 0) * 10) / 10;
      if (bw > 0 && cs.borderTopStyle !== "none") {
        const bc = parseColorInfo(cs.borderTopColor);
        if (bc.isColor && !bc.transparent) {
          addBucket("border-color", "colors", bc.norm, { el, boost: 1 });
        }
      }

      // Uniform Scale Radii (exclude 0px & pill sentinels >= 100px)
      if (cs.borderTopLeftRadius === cs.borderTopRightRadius &&
          cs.borderTopLeftRadius === cs.borderBottomRightRadius &&
          cs.borderTopLeftRadius === cs.borderBottomLeftRadius) {
        const r = Math.round(parseFloat(cs.borderTopLeftRadius) || 0);
        if (r > 0 && r < 100) {
          addBucket("border-radius", "radius", `${r}px`, { el, num: r, unit: "px", displayVal: r, boost: roleBoost });
        }
      }

      // Flex / Grid Gap
      if (/flex|grid/.test(cs.display) && cs.gap && cs.gap !== "normal" && cs.gap !== "0px" && !cs.gap.includes(" ")) {
        const g = Math.round(parseFloat(cs.gap) || 0);
        if (g > 0 && g <= 96) {
          addBucket("gap", "spacing", `${g}px`, { el, num: g, unit: "px", displayVal: g, boost: 2 });
        }
      }

      // Uniform or Symmetric Padding
      const pt = Math.round(parseFloat(cs.paddingTop) || 0);
      const pb = Math.round(parseFloat(cs.paddingBottom) || 0);
      const pl = Math.round(parseFloat(cs.paddingLeft) || 0);
      const pr = Math.round(parseFloat(cs.paddingRight) || 0);
      if (pt > 0 && pt === pb && pl === pr && pt === pl && pt <= 96) {
        addBucket("padding", "spacing", `${pt}px`, { el, num: pt, unit: "px", displayVal: pt, boost: roleBoost });
      } else if (pt > 0 && pt === pb && pt <= 96) {
        addBucket("padding-block", "spacing", `${pt}px`, { el, num: pt, unit: "px", displayVal: pt, boost: roleBoost });
      }
    };

    const docEl = document.documentElement;
    const docCs = getComputedStyle(docEl);
    const docBg = parseColorInfo(docCs.backgroundColor);
    if (docBg.isColor && !docBg.transparent) {
      addBucket("background-color", "colors", docBg.norm, { el: docEl, boost: 12 });
    }

    let walkedNodes = 0;
    const MAX_SCAN_NODES = 1800;
    const walker = document.createTreeWalker(document.body || docEl, NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (node.id === "design-control-dock-host" || String(node.id || "").startsWith("__dcd-") || node.hasAttribute?.("data-dcd-overlay")) {
          return NodeFilter.FILTER_REJECT;
        }
        if (/^(SCRIPT|STYLE|NOSCRIPT|LINK|META|TEMPLATE)$/.test(node.tagName)) return NodeFilter.FILTER_REJECT;
        if (node.hasAttribute("hidden")) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    let curNode = document.body;
    while (curNode && walkedNodes < MAX_SCAN_NODES) {
      walkedNodes++;
      if (curNode.id) domIndex.ids.add(curNode.id);
      if (curNode.classList) curNode.classList.forEach((c) => domIndex.classes.add(c));
      const cs = getComputedStyle(curNode);
      if (cs.display !== "none") {
        inspectElForComputed(curNode, cs);
      }
      if (curNode.tagName === "svg" || curNode instanceof SVGElement) {
        // Skip internal SVG child shapes to prevent tree bloat
        let sib = walker.nextSibling();
        while (!sib && walker.parentNode()) sib = walker.nextSibling();
        curNode = sib;
        continue;
      }
      curNode = walker.nextNode();
    }

    // 2. CSSOM AST Walk (Active CSS Vars + Consumer Ranking)
    const declMap = new Map();       // prop -> Array<{ selector, value }>
    const varConsumers = new Map();  // prop -> Array<{ selector, cssProp, weight, matches }>
    const varAliases = new Map();    // aliasProp -> Set<referencedProp>
    const propMetaHints = new Map(); // @property syntax hints
    let blockedSheets = 0;

    const walkCssRules = (ruleList, parentSel = "") => {
      if (!ruleList) return;
      for (const rule of Array.from(ruleList)) {
        if (rule.type === 4 /* MEDIA */ && rule.conditionText) {
          try { if (!window.matchMedia(rule.conditionText).matches) continue; } catch {}
        }
        if (rule.type === 12 /* SUPPORTS */ && rule.conditionText) {
          try { if (!CSS.supports(rule.conditionText)) continue; } catch {}
        }
        if (rule.syntax && rule.name) {
          propMetaHints.set(rule.name, { syntax: rule.syntax, initialValue: rule.initialValue });
        }
        if (rule.style) {
          let sel = rule.selectorText || parentSel;
          if (parentSel && sel.includes("&")) sel = sel.replace(/&/g, parentSel);
          else if (parentSel && rule.selectorText) sel = `${parentSel} ${rule.selectorText}`;
          const matchesDom = canSelectorMatchDom(sel, domIndex);

          for (const prop of Array.from(rule.style)) {
            const val = rule.style.getPropertyValue(prop).trim();
            if (!val) continue;
            if (prop.startsWith("--")) {
              if (prop.startsWith("--tw-") || /^--(direction|dir|webkit-|moz-|undefined)/.test(prop)) continue;
              if (!declMap.has(prop)) declMap.set(prop, []);
              declMap.get(prop).push({ selector: sel, value: val });
              extractVarRefs(val).forEach((ref) => {
                if (!varAliases.has(prop)) varAliases.set(prop, new Set());
                varAliases.get(prop).add(ref);
              });
            } else if (matchesDom && val.includes("var(")) {
              const w = propVisualWeight(prop);
              extractVarRefs(val).forEach((ref) => {
                if (!varConsumers.has(ref)) varConsumers.set(ref, []);
                varConsumers.get(ref).push({ selector: sel, cssProp: prop, weight: w });
              });
            }
          }
        }
        if (rule.cssRules && rule.cssRules.length > 0) {
          walkCssRules(rule.cssRules, rule.selectorText || parentSel);
        }
      }
    };

    for (const sheet of Array.from(document.styleSheets)) {
      try { walkCssRules(sheet.cssRules); } catch { blockedSheets++; }
    }

    // Cross-origin CSSOM fallback: enumerate active computed vars from :root & body
    const rootStyle = getComputedStyle(docEl);
    const bodyStyle = document.body ? getComputedStyle(document.body) : rootStyle;
    if (blockedSheets > 0 || declMap.size === 0) {
      for (const prop of Array.from(rootStyle)) {
        if (!prop.startsWith("--") || prop.startsWith("--tw-") || declMap.has(prop)) continue;
        const val = rootStyle.getPropertyValue(prop).trim();
        if (val) declMap.set(prop, [{ selector: ":root", value: val }]);
      }
    }

    // Compute consumer scores + active scope per CSS variable
    const selectorHitCache = new Map();
    const getHitCount = (sel) => {
      if (selectorHitCache.has(sel)) return selectorHitCache.get(sel);
      let count = 0;
      try {
        // Strip pseudo-classes like :hover/:focus for hit estimation
        const baseSel = sel.replace(/:(hover|focus|focus-visible|active|visited|disabled)/g, "");
        if (baseSel && canSelectorMatchDom(baseSel, domIndex)) {
          count = Math.min(200, document.querySelectorAll(baseSel).length);
        }
      } catch {}
      selectorHitCache.set(sel, count);
      return count;
    };

    const varScores = new Map();
    const varHitCounts = new Map();
    for (const [ref, consumers] of varConsumers.entries()) {
      let score = 0;
      let hits = 0;
      for (const c of consumers) {
        const n = getHitCount(c.selector);
        if (n > 0) {
          hits += n;
          score += Math.min(25, n) * c.weight;
        }
      }
      varScores.set(ref, score);
      varHitCounts.set(ref, hits);
    }

    // Propagate alias scores backwards (max 4 hops)
    for (let hop = 0; hop < 4; hop++) {
      for (const [alias, refs] of varAliases.entries()) {
        const aliasScore = varScores.get(alias) || 0;
        if (aliasScore <= 0) continue;
        refs.forEach((r) => {
          varScores.set(r, (varScores.get(r) || 0) + aliasScore * 0.7);
          varHitCounts.set(r, Math.max(varHitCounts.get(r) || 0, varHitCounts.get(alias) || 0));
        });
      }
    }

    // Build CSS-var tokens
    const tokens = {};
    const activeVarControlValues = new Set(); // "category::normVal" to deduplicate computed tokens
    const resolveChain = (val, scopeStyle, seen = new Set()) => {
      let cur = val;
      for (let i = 0; i < 6; i++) {
        const m = cur.match(/^var\(\s*(--[a-zA-Z0-9_-]+)(?:\s*,\s*([^)]+))?\s*\)$/);
        if (!m) break;
        const ref = m[1];
        if (seen.has(ref)) break;
        seen.add(ref);
        const next = scopeStyle.getPropertyValue(ref).trim() || m[2] || "";
        if (!next) break;
        cur = next.trim();
      }
      return cur;
    };

    const sortedVarNames = Array.from(declMap.keys()).sort((a, b) => (varScores.get(b) || 0) - (varScores.get(a) || 0));
    const totalVarsCount = sortedVarNames.length;

    for (const prop of sortedVarNames) {
      const decls = declMap.get(prop);
      // Pick winning matched scope (prefer non-:root active theme overrides)
      let scopeSel = ":root";
      let scopeEl = docEl;
      for (let i = decls.length - 1; i >= 0; i--) {
        const d = decls[i];
        if (/(^|[\s,])(:root|html)([\s,:\[]|$)/.test(d.selector)) { scopeSel = ":root"; scopeEl = docEl; break; }
        try {
          const el = document.querySelector(d.selector);
          if (el) { scopeSel = d.selector; scopeEl = el; break; }
        } catch {}
      }
      const scopeStyle = scopeEl === docEl ? rootStyle : getComputedStyle(scopeEl);
      const rawComputed = scopeStyle.getPropertyValue(prop).trim() || decls[decls.length - 1].value;
      const resolved = resolveChain(rawComputed, scopeStyle);
      if (!resolved || /^(ltr|rtl|auto|none|normal|inherit|initial|unset)$/i.test(resolved)) continue;

      const hitCount = varHitCounts.get(prop) || 0;
      const rawScore = varScores.get(prop) || 0;
      const noiseDemote = /artwork|illustration|emoji|syntax|hljs|monaco|codemirror|scrollbar/i.test(prop) ? 0.15 : 1;
      const score = rawScore * noiseDemote;
      const unused = blockedSheets === 0 && totalVarsCount > 25 && hitCount === 0;

      // RGB/HSL space-separated triplet support (Tailwind/shadcn)
      const tripletHex = rgbTripletToHex(resolved);
      if (tripletHex && /color|bg|fg|accent|primary|border|muted|card|ring|surface/i.test(prop)) {
        tokens[prop] = {
          id: prop, kind: "css-var", varName: prop, scopeSelector: scopeSel,
          value: tripletHex, valueFormat: "rgb-triplet",
          category: "colors", label: prop.replace(/^--/, ""), hitCount, score, unused,
        };
        if (!unused) activeVarControlValues.add(`colors::${tripletHex}`);
        continue;
      }

      const col = parseColorInfo(resolved);
      if (col.isColor && !col.transparent) {
        tokens[prop] = {
          id: prop, kind: "css-var", varName: prop, scopeSelector: scopeSel,
          value: col.norm, valueFormat: "css",
          category: "colors", label: prop.replace(/^--/, ""), hitCount, score, unused,
        };
        if (!unused) activeVarControlValues.add(`colors::${col.norm}`);
        continue;
      }

      const parsed = parseNumeric(resolved);
      if (parsed) {
        let unit = parsed.unit;
        const category = categorizeToken(prop, resolved, parsed);
        // 4-tier unitless 0 inference
        if (parsed.num === 0 && unit === "") {
          const hint = propMetaHints.get(prop);
          const consumers = varConsumers.get(prop) || [];
          if (hint?.syntax?.includes("length")) unit = "px";
          else if (consumers.some((c) => /padding|margin|gap|radius|width|height|inset|font-size|letter-spacing|border-width/.test(c.cssProp))) unit = "px";
          else if (consumers.some((c) => /duration/.test(c.cssProp))) unit = "ms";
          else if (/spacing|radius|borders/.test(category) || (/typography/.test(category) && !/weight|line-height/.test(prop))) unit = "px";
        }
        const bounds = computeBounds(prop, category, { num: parsed.num, unit });
        tokens[prop] = {
          id: prop, kind: "css-var", varName: prop, scopeSelector: scopeSel,
          value: parsed.num, unit, ...bounds, valueFormat: "css",
          category, label: prop.replace(/^--/, ""), hitCount, score, unused,
        };
        if (!unused) activeVarControlValues.add(`${category}::${parsed.num}${unit}`);
      }
    }

    // 3. Build Top Computed Live Tokens (always works, fills gaps & Tailwind/inline sites)
    const computedSorted = Array.from(buckets.values()).sort((a, b) => b.weight - a.weight);
    const catCaps = { colors: 14, typography: 8, radius: 5, spacing: 8 };
    const catCounts = {};

    for (const b of computedSorted) {
      if ((catCounts[b.category] || 0) >= (catCaps[b.category] || 6)) continue;
      // Skip if an active CSS variable already controls this exact visual value in this category
      if (activeVarControlValues.has(`${b.category}::${b.normVal}`)) continue;

      catCounts[b.category] = (catCounts[b.category] || 0) + 1;
      const topSels = Array.from(b.selectors.entries()).sort((x, y) => y[1] - x[1]).slice(0, 3).map(([s]) => s);
      const roleHint = b.roleHints.has("body") ? "Page"
        : b.roleHints.has("h1") ? "H1"
        : b.roleHints.has("h2") ? "H2"
        : b.roleHints.has("button") ? "Button"
        : topSels[0] || "";
      const propShort = b.cssProp === "background-color" ? "Fill"
        : b.cssProp === "color" ? "Text"
        : b.cssProp === "border-color" ? "Border"
        : b.cssProp === "font-size" ? "Size"
        : b.cssProp === "border-radius" ? "Radius"
        : b.cssProp === "padding-block" ? "Pad Y"
        : b.cssProp === "padding" ? "Pad"
        : "Gap";
      const label = roleHint ? `${roleHint} ${propShort} (${b.count})` : `${propShort} · ${b.normVal} (${b.count})`;
      const id = `cmp:${b.cssProp}:${b.normVal}`;

      if (b.category === "colors") {
        tokens[id] = {
          id, kind: "computed", cssProp: b.cssProp, category: "colors", label,
          value: b.normVal, matchSignature: b.normVal,
          hitCount: b.count, score: b.weight, sampleSelectors: topSels, elementRefs: b.refs,
        };
      } else {
        const bounds = computeBounds(b.cssProp, b.category, { num: b.num, unit: b.unit });
        tokens[id] = {
          id, kind: "computed", cssProp: b.cssProp, category: b.category, label,
          value: b.displayVal, unit: b.unit, ...bounds, matchSignature: b.normVal,
          hitCount: b.count, score: b.weight, sampleSelectors: topSels, elementRefs: b.refs,
        };
      }
    }

    return tokens;
  };

  const applyComputedToken = (key, meta, newValue) => {
    const cssVal = meta.unit ? `${newValue}${meta.unit}` : String(newValue);
    let rec = state.activeComputed.get(key);
    const init = state.initialTokens[key];
    const isBackToInitial = init && String(init.value) === String(newValue);

    if (isBackToInitial) {
      if (rec) {
        state.internalMutationDepth++;
        try {
          document.querySelectorAll(`[data-dcd~="${rec.shortId}"]`).forEach((el) => {
            const parts = (el.getAttribute("data-dcd") || "").split(/\s+/).filter((p) => p && p !== rec.shortId);
            if (parts.length) el.setAttribute("data-dcd", parts.join(" "));
            else el.removeAttribute("data-dcd");
          });
          rec.varRule.style.removeProperty(`--__dcd-${rec.shortId}`);
          rec.targetRule.style.removeProperty(meta.cssProp);
        } finally {
          state.internalMutationDepth--;
        }
        state.activeComputed.delete(key);
      }
      return;
    }

    if (!rec) {
      const sheet = ensureLiveStyleSheet("__dcd-live-style");
      const shortId = `t${state.computedIdSeq++}`;
      const varIdx = sheet.insertRule(`:root { --__dcd-${shortId}: ${cssVal}; }`, sheet.cssRules.length);
      const varRule = sheet.cssRules[varIdx];
      const tgtIdx = sheet.insertRule(`[data-dcd~="${shortId}"] { ${meta.cssProp}: var(--__dcd-${shortId}) !important; }`, sheet.cssRules.length);
      const targetRule = sheet.cssRules[tgtIdx];

      state.internalMutationDepth++;
      try {
        (meta.elementRefs || []).forEach((ref) => {
          const el = ref.deref();
          if (!el || !document.contains(el)) return;
          const prev = el.getAttribute("data-dcd") || "";
          if (!prev.split(/\s+/).includes(shortId)) {
            el.setAttribute("data-dcd", prev ? `${prev} ${shortId}` : shortId);
          }
        });
      } finally {
        state.internalMutationDepth--;
      }
      rec = { shortId, varRule, targetRule };
      state.activeComputed.set(key, rec);
    } else {
      // 60fps 1-line update
      rec.varRule.style.setProperty(`--__dcd-${rec.shortId}`, cssVal);
    }
  };

  const applyToken = (key, meta) => {
    if (meta.kind === "computed") {
      applyComputedToken(key, meta, meta.value);
      return;
    }
    const rawOut = meta.valueFormat === "rgb-triplet"
      ? (hexToRgbTriplet(String(meta.value)) || String(meta.value))
      : (meta.unit ? `${meta.value}${meta.unit}` : String(meta.value));

    if (!meta.scopeSelector || meta.scopeSelector === ":root" || meta.scopeSelector === "html") {
      document.documentElement.style.setProperty(key, rawOut);
    } else {
      const sheet = ensureLiveStyleSheet("__dcd-scoped-vars");
      let rule = Array.from(sheet.cssRules).find((r) => r.selectorText === meta.scopeSelector);
      if (!rule) {
        const idx = sheet.insertRule(`${meta.scopeSelector} {}`, sheet.cssRules.length);
        rule = sheet.cssRules[idx];
      }
      rule.style.setProperty(key, rawOut, "important");
    }
    window.dispatchEvent(new CustomEvent("design-dock:tokens-changed", { detail: { key } }));
  };

  const clearTokenOverride = (key, meta) => {
    if (meta.kind === "computed") {
      applyComputedToken(key, meta, state.initialTokens[key]?.value ?? meta.value);
      window.dispatchEvent(new CustomEvent("design-dock:tokens-changed", { detail: { key } }));
      return;
    }
    if (!meta.scopeSelector || meta.scopeSelector === ":root" || meta.scopeSelector === "html") {
      document.documentElement.style.removeProperty(key);
    } else {
      const el = document.getElementById("__dcd-scoped-vars");
      if (el?.sheet) {
        const rule = Array.from(el.sheet.cssRules).find((r) => r.selectorText === meta.scopeSelector);
        if (rule) rule.style.removeProperty(key);
      }
    }
    window.dispatchEvent(new CustomEvent("design-dock:tokens-changed", { detail: { key } }));
  };

  const isTokenModified = (key) => {
    const init = state.initialTokens[key];
    return !init || String(init.value) !== String(state.tokens[key]?.value);
  };

  // --- Snapshot & Coalesced Undo ---
  const ensureSnapshot = (el) => {
    if (!el || state.elementSnapshots.has(el)) return;
    const directTexts = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => [n, n.nodeValue]);
    const attrs = {};
    ["src", "alt", "href", "placeholder"].forEach((a) => {
      attrs[a] = el.hasAttribute(a) ? el.getAttribute(a) : null;
    });
    state.elementSnapshots.set(el, {
      hadStyleAttr: el.hasAttribute("style"),
      styleAttr: el.getAttribute("style"),
      hasCEAttr: el.hasAttribute("contenteditable"),
      prevCE: el.getAttribute("contenteditable"),
      hasChildren: el.children.length > 0,
      directTexts,
      textContent: el.children.length === 0 ? el.textContent : null,
      attrs,
    });
  };

  const detachConflictingComputedTokens = (el, propMap) => {
    const dcd = el.getAttribute("data-dcd");
    if (!dcd) return [];
    const kebabProps = new Set(Object.keys(propMap).map(toKebab));
    const overlaps = (tokenProp) => {
      if (kebabProps.has(tokenProp)) return true;
      if (tokenProp === "padding" && (kebabProps.has("padding-block") || kebabProps.has("padding-inline"))) return true;
      return false;
    };
    const tokens = dcd.split(/\s+/).filter(Boolean);
    const detached = [];
    const kept = [];
    for (const sid of tokens) {
      let matched = false;
      for (const [, rec] of state.activeComputed.entries()) {
        if (rec.shortId === sid && overlaps(rec.targetRule.style[0])) {
          detached.push(sid);
          matched = true;
          break;
        }
      }
      if (!matched) kept.push(sid);
    }
    if (detached.length) {
      state.internalMutationDepth++;
      try {
        if (kept.length) el.setAttribute("data-dcd", kept.join(" "));
        else el.removeAttribute("data-dcd");
      } finally {
        state.internalMutationDepth--;
      }
    }
    return detached;
  };

  const pushCoalescedUndo = (coalesceKey, entryFactory) => {
    const now = Date.now();
    const top = state.undoStack[state.undoStack.length - 1];
    if (coalesceKey && top && top.coalesceKey === coalesceKey && (state.activeDrag || now - top.ts < 450)) {
      top.ts = now;
      return;
    }
    state.undoStack.push({ coalesceKey, ts: now, undo: entryFactory() });
    if (state.undoStack.length > 80) state.undoStack.shift();
  };

  const runUndo = () => {
    while (state.undoStack.length > 0) {
      const item = state.undoStack.pop();
      if (!item) continue;
      if (item.source === "mesurer") {
        if (window.__DCD_MESURER__?.isOpen?.() && item.undo()) {
          setStatus("Undid Measurer action");
          return;
        }
        continue;
      }
      state.gestureSeq++;
      const prevScroll = bodyEl.scrollTop;
      item.undo();
      updateOverlays();
      render();
      bodyEl.scrollTop = prevScroll;
      setStatus("Undid change");
      return;
    }
    if (window.__DCD_MESURER__?.isOpen?.() && window.__DCD_MESURER__?.canUndo?.() && window.__DCD_MESURER__.undo()) {
      setStatus("Undid Measurer action");
      return;
    }
    setStatus("Nothing to undo");
  };
  window.__DCD_UNIFIED_UNDO__ = runUndo;

  const setOverrideSlot = (sel, patch) => {
    const existing = state.elementOverrides.get(sel) || { styles: {}, attrs: {} };
    state.elementOverrides.set(sel, {
      styles: { ...existing.styles, ...(patch.styles || {}) },
      attrs: { ...existing.attrs, ...(patch.attrs || {}) },
      text: patch.text !== undefined ? patch.text : existing.text,
      applyAll: patch.applyAll !== undefined ? patch.applyAll : existing.applyAll,
    });
  };
  const restoreOverrideSlot = (sel, slot) => {
    if (!slot) state.elementOverrides.delete(sel);
    else state.elementOverrides.set(sel, slot);
  };
  const cloneSlot = (slot) => slot ? { styles: { ...slot.styles }, attrs: { ...slot.attrs }, text: slot.text, applyAll: slot.applyAll } : null;

  // --- Element Classification ---
  const classifyElement = (el, cs) => {
    const tag = el.tagName;
    const isSvg = el instanceof SVGElement;
    const isSvgRoot = tag.toLowerCase() === "svg";
    const isMediaEl = tag === "IMG" || tag === "VIDEO" || tag === "PICTURE";
    const mediaTarget = tag === "PICTURE" ? el.querySelector("img") : el;
    const isFormInput = (tag === "INPUT" && TEXT_INPUT_TYPES.has((el.type || "text").toLowerCase())) || tag === "TEXTAREA";
    const isVoidOrReplaced = VOID_OR_REPLACED.has(tag);
    const disp = cs.display || "block";
    const sel = getUniqueSelector(el);
    const entry = state.elementOverrides.get(sel);
    const isContainer = !isSvg && !isMediaEl && !isVoidOrReplaced && (/flex|grid/.test(disp) || el.children.length > 0 || Boolean(entry?.styles?.display));
    const directTexts = getDirectNonEmptyTextNodes(el);
    const canEditText = !isSvg && !isVoidOrReplaced && ((el.children.length === 0 && el.textContent.trim().length > 0) || directTexts.length > 0);
    const isTextual = !isSvg && !isMediaEl && (/^(H[1-6]|P|SPAN|A|BUTTON|LABEL|LI|STRONG|EM|CODE)$/.test(tag) || canEditText);
    return { tag, isSvg, isSvgRoot, isMediaEl, mediaTarget, isFormInput, isVoidOrReplaced, isContainer, isTextual, canEditText, directTexts, disp };
  };

  // --- Shadow DOM UI (Anodized Carbon Instrument System) ---
  const host = document.createElement("div");
  host.id = "design-control-dock-host";
  document.documentElement.appendChild(host);
  const shadow = host.attachShadow({ mode: "open" });

  shadow.innerHTML = `
    <style>
      :host {
        all: initial;
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, sans-serif;
        --dk-bg: rgba(12, 13, 16, 0.94);
        --dk-surface: rgba(255, 255, 255, 0.042);
        --dk-surface-hover: rgba(255, 255, 255, 0.078);
        --dk-recessed: rgba(4, 5, 7, 0.58);
        --dk-border: rgba(255, 255, 255, 0.08);
        --dk-border-strong: rgba(255, 255, 255, 0.145);
        --dk-text: #f4f2ec;
        --dk-muted: #9c988e;
        --dk-dim: #807d75;
        --dk-accent: #f05a2b;
        --dk-accent-soft: rgba(240, 90, 43, 0.16);
        --dk-accent-border: rgba(240, 90, 43, 0.46);
        --dk-accent-text: #ffa285;
        --dk-mod: #f05a2b;
      }
      * { box-sizing: border-box; }
      .dock {
        position: fixed; bottom: 16px; right: 16px; z-index: 2147483647;
        width: 352px; max-width: calc(100vw - 24px); max-height: 85vh; display: flex; flex-direction: column;
        background: var(--dk-bg); color: var(--dk-text);
        border: 1px solid rgba(255, 255, 255, 0.105); border-radius: 14px;
        box-shadow: 0 24px 64px rgba(0,0,0,0.74), 0 0 0 1px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.09);
        backdrop-filter: blur(20px) saturate(115%);
        font-size: 12px; overflow: visible;
      }
      @media (max-width: 480px) {
        .dock { bottom: 10px; right: 10px; max-width: calc(100vw - 20px); }
      }
      .dock.collapsed { width: auto; }
      .dock.collapsed .body, .dock.collapsed .tabs,
      .dock.collapsed .footer, .dock.collapsed .status,
      .dock.collapsed .export-menu,
      .dock.collapsed .header-actions > :not(#collapseBtn) { display: none; }

      .header {
        display: flex; align-items: center; justify-content: space-between; gap: 6px;
        padding: 9px 10px; border-bottom: 1px solid var(--dk-border);
        border-radius: 13px 13px 0 0;
        background: rgba(255, 255, 255, 0.018); cursor: grab; user-select: none; flex-shrink: 0;
      }
      .dock.collapsed .header { border-bottom: none; padding: 7px 10px; border-radius: 13px; }
      .header:active { cursor: grabbing; }
      .title { font-weight: 600; font-size: 12px; letter-spacing: -0.015em; display: flex; align-items: center; gap: 6px; white-space: nowrap; }
      .logo-btn {
        position: relative; width: 22px; height: 22px; padding: 0; flex: 0 0 22px;
        display: inline-grid; place-items: center; border: none; border-radius: 6px;
        background: transparent; color: var(--dk-text); cursor: inherit;
        transition: background 140ms ease, box-shadow 140ms ease, color 140ms ease;
      }
      .logo-btn > span { grid-area: 1 / 1; display: flex; transition: opacity 140ms ease, transform 140ms ease; }
      .logo-btn .logo-close { opacity: 0; transform: scale(0.6); }
      .logo-btn.armed {
        cursor: pointer; background: rgba(239, 68, 68, 0.18); color: #fca5a5;
        box-shadow: inset 0 0 0 1px rgba(248, 113, 113, 0.42);
      }
      .logo-btn.armed .logo-face { opacity: 0; transform: scale(0.6); }
      .logo-btn.armed .logo-close { opacity: 1; transform: none; }
      .logo-btn.armed:hover { background: rgba(239, 68, 68, 0.28); }
      .header-actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }

      .tool-pill {
        display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 8px;
        border-radius: 6px; border: 1px solid var(--dk-border); background: var(--dk-surface);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);
        color: #e5e2d8; font-size: 11px; font-weight: 500; cursor: pointer; transition: all 120ms;
      }
      .tool-pill:hover { background: var(--dk-surface-hover); color: #fff; border-color: var(--dk-border-strong); }
      .tool-pill.active {
        background: var(--dk-accent-soft); border-color: var(--dk-accent-border); color: var(--dk-accent-text);
        box-shadow: inset 0 1px 0 rgba(255, 162, 133, 0.18);
      }
      .tool-pill.note-active { background: rgba(245, 158, 11, 0.18); border-color: rgba(245, 158, 11, 0.54); color: #fde68a; }

      .ghost-icon-btn {
        display: inline-flex; align-items: center; justify-content: center;
        width: 24px; height: 24px; border: none; border-radius: 6px; padding: 0;
        background: transparent; color: var(--dk-muted); cursor: pointer; flex-shrink: 0; transition: all 120ms;
      }
      .ghost-icon-btn:hover { background: var(--dk-surface-hover); color: var(--dk-text); }
      .ghost-icon-btn.active { background: rgba(239, 68, 68, 0.18); color: #fca5a5; }
      .ghost-icon-btn.mesurer-active { background: var(--dk-accent-soft); color: var(--dk-accent-text); box-shadow: inset 0 0 0 1px var(--dk-accent-border); }
      .hdr-sep { width: 1px; height: 14px; background: var(--dk-border); margin: 0 2px; }
      .mod-site-bar {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 6px 8px; border-radius: 8px;
        background: var(--dk-recessed); border: 1px solid var(--dk-border);
      }
      .mod-site-left { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; color: var(--dk-muted); }
      .mod-origin { font-family: ui-monospace, monospace; font-size: 11px; color: var(--dk-text); font-weight: 500; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; }
      .mod-pill {
        flex-shrink: 0; display: inline-flex; align-items: center; gap: 4px;
        padding: 1px 7px; border-radius: 999px; font-size: 10px; font-weight: 600;
        background: rgba(255,255,255,0.05); border: 1px solid var(--dk-border); color: var(--dk-muted);
      }
      .mod-pill.active { background: rgba(16, 185, 129, 0.14); border-color: rgba(16, 185, 129, 0.40); color: #6ee7b7; }
      .mod-pill.locked { background: rgba(245, 158, 11, 0.14); border-color: rgba(245, 158, 11, 0.40); color: #fde68a; }
      .mod-pill.paused { background: var(--dk-accent-soft); border-color: var(--dk-accent-border); color: var(--dk-accent-text); }
      .mod-telemetry {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
        padding: 0 2px; font-size: 10.5px; color: var(--dk-muted);
      }
      .mod-vault-badge {
        display: inline-flex; align-items: center; gap: 4px; color: var(--dk-dim);
        font-size: 10px; white-space: nowrap; cursor: help;
      }
      .mod-cta-row { display: flex; align-items: center; gap: 6px; }
      .mod-cta-row .btn { height: 28px; font-size: 11px; padding: 0 10px; flex: 0 1 auto; white-space: nowrap; }
      .btn-mod-primary {
        flex: 1 1 0 !important;
        background: linear-gradient(180deg, #faf9f5 0%, #e6e3da 100%) !important;
        border: 1px solid rgba(244, 242, 236, 0.72) !important;
        box-shadow: inset 0 1px 0 #ffffff, 0 1px 3px rgba(0, 0, 0, 0.42) !important;
        color: #0c0d10 !important; font-weight: 600 !important;
      }
      .btn-mod-primary:hover { background: linear-gradient(180deg, #ffffff 0%, #eeece4 100%) !important; }
      .btn-ghost-danger {
        background: rgba(255, 255, 255, 0.025) !important;
        border-color: rgba(255, 255, 255, 0.09) !important;
        box-shadow: none !important; color: var(--dk-muted) !important; padding: 0 8px !important;
      }
      .btn-ghost-danger:hover {
        background: rgba(239, 68, 68, 0.14) !important;
        border-color: rgba(248, 113, 113, 0.36) !important;
        color: #fca5a5 !important;
      }
      .mod-icon-toggle {
        width: 28px; height: 28px; flex: 0 0 28px; border-radius: 7px;
        display: inline-flex; align-items: center; justify-content: center;
        border: 1px solid var(--dk-border); background: var(--dk-surface); color: var(--dk-muted); cursor: pointer;
      }
      .mod-icon-toggle:hover { background: var(--dk-surface-hover); color: var(--dk-text); }
      .mod-icon-toggle.active { background: var(--dk-accent-soft); border-color: var(--dk-accent-border); color: var(--dk-accent-text); }
      .mod-hint { font-size: 10.5px; color: var(--dk-muted); line-height: 1.45; margin: 0 0 6px; }
      input[type="password"] {
        width: 100%; min-width: 0; background: var(--dk-recessed); color: var(--dk-text);
        border: 1px solid var(--dk-border); border-radius: 7px; padding: 5px 8px;
        font-size: 11px; font-family: ui-monospace, monospace; outline: none; transition: border-color 120ms;
      }
      input[type="password"]:focus { border-color: var(--dk-accent); }

      .tabs {
        display: flex; gap: 2px; margin: 8px 10px 4px; padding: 3px;
        background: var(--dk-recessed); border: 1px solid var(--dk-border); border-radius: 9px; flex-shrink: 0;
      }
      .tab {
        flex: 1; padding: 5px 6px; text-align: center; cursor: pointer; border-radius: 6px;
        color: var(--dk-muted); font-weight: 500; font-size: 11px; transition: all 120ms;
        display: flex; align-items: center; justify-content: center; gap: 5px;
      }
      .tab:hover { color: var(--dk-text); }
      .tab.active {
        color: #fff; background: rgba(255, 255, 255, 0.095);
        box-shadow: 0 1px 2px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.10);
      }
      .tab-badge {
        padding: 0 5px; border-radius: 999px; font-size: 9.5px; font-variant-numeric: tabular-nums;
        background: rgba(245, 158, 11, 0.24); color: #fcd34d;
      }
      .tab-badge.on {
        background: rgba(16, 185, 129, 0.22); color: #6ee7b7;
      }

      .body {
        padding: 6px 11px 10px; overflow-y: auto; overflow-x: hidden; flex: 1; min-height: 0;
        display: flex; flex-direction: column; gap: 8px; scrollbar-gutter: stable;
      }
      .body::-webkit-scrollbar { width: 4px; }
      .body::-webkit-scrollbar-track { background: transparent; }
      .body::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.14); border-radius: 999px; }

      .search-wrap { position: relative; flex: 1; display: flex; align-items: center; min-width: 0; }
      .search-ico { position: absolute; left: 8px; color: var(--dk-dim); pointer-events: none; display: flex; }
      .search-clear {
        position: absolute; right: 6px; border: none; background: transparent; color: var(--dk-muted);
        cursor: pointer; font-size: 12px; padding: 0 3px; display: none;
      }
      .search-wrap input { padding-left: 26px !important; padding-right: 22px !important; }

      .pills {
        display: flex; gap: 3px; overflow-x: auto; padding-bottom: 2px; flex-shrink: 0;
        scrollbar-width: none; -webkit-mask-image: linear-gradient(to right, #000 92%, transparent 100%);
      }
      .pills::-webkit-scrollbar { display: none; }
      .pill {
        flex: 0 0 auto; padding: 3px 8px; border-radius: 999px; font-size: 10.5px; cursor: pointer;
        background: transparent; color: var(--dk-muted); border: 1px solid transparent; white-space: nowrap; transition: all 120ms;
      }
      .pill:hover { color: var(--dk-text); background: var(--dk-surface); }
      .pill.active { background: var(--dk-accent-soft); border-color: var(--dk-accent-border); color: var(--dk-accent-text); font-weight: 500; }

      .section { border-bottom: 1px solid var(--dk-border); padding-bottom: 9px; }
      .section:last-child { border-bottom: none; padding-bottom: 2px; }
      .group-head {
        display: flex; justify-content: space-between; align-items: center; cursor: pointer;
        padding: 4px 6px; margin: 0 -6px 5px; border-radius: 6px; user-select: none; transition: background 120ms;
      }
      .group-head:hover { background: var(--dk-surface); }
      .group-left { display: flex; align-items: center; gap: 5px; }
      .chev { display: inline-flex; color: var(--dk-dim); transition: transform 140ms ease; }
      .chev.col { transform: rotate(-90deg); }
      .group-title { font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--dk-muted); font-weight: 600; }
      .group-count { font-size: 10px; color: var(--dk-dim); font-variant-numeric: tabular-nums; }

      .row { display: flex; flex-direction: column; gap: 3px; margin-bottom: 8px; }
      .row:last-child { margin-bottom: 0; }
      .row-inline { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 28px; margin-bottom: 6px; }
      .row-inline:last-child { margin-bottom: 0; }
      .row-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px; }
      .row-2col > * { min-width: 0; }
      .row-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; min-width: 0; }
      .label {
        color: #e5e2d8; font-size: 11px; display: flex; align-items: center; gap: 5px;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0;
      }
      .empty-state {
        display: flex; flex-direction: column; gap: 9px;
        padding: 11px 12px; border-radius: 9px;
        background: var(--dk-surface); border: 1px solid var(--dk-border);
        color: var(--dk-muted); font-size: 11.5px; line-height: 1.55; white-space: normal;
      }
      .empty-lead { margin: 0; display: block; color: #c7c3b8; white-space: normal; }
      .empty-tip {
        margin: 0; display: block; padding: 7px 9px; border-radius: 7px;
        background: var(--dk-recessed); border: 1px solid var(--dk-border);
        border-left: 2px solid var(--dk-accent-border);
        color: var(--dk-muted); font-size: 11px; line-height: 1.5; white-space: normal;
      }
      .empty-tip-lbl { color: var(--dk-text); font-weight: 600; margin-right: 4px; }
      .kbd-inline {
        display: inline-block; padding: 0 5px; margin: 0 1px; border-radius: 4px;
        background: rgba(255, 255, 255, 0.075); border: 1px solid var(--dk-border-strong);
        color: var(--dk-text); font-size: 10.5px; font-weight: 600; line-height: 1.5;
        vertical-align: baseline; white-space: nowrap;
      }
      .kbd-inline.pick { background: var(--dk-accent-soft); border-color: var(--dk-accent-border); color: var(--dk-accent-text); }
      .kbd-inline.note { background: rgba(245, 158, 11, 0.14); border-color: rgba(245, 158, 11, 0.42); color: #fde68a; }
      .mod-dot { width: 5px; height: 5px; border-radius: 50%; background: var(--dk-mod); box-shadow: 0 0 6px rgba(240, 90, 43, 0.55); flex-shrink: 0; }
      .val-wrap { display: flex; align-items: center; gap: 4px; min-width: 0; max-width: 52%; flex-shrink: 0; }
      .val-pill {
        padding: 1px 6px; border-radius: 5px; background: var(--dk-recessed); border: 1px solid rgba(255,255,255,0.06);
        color: #e5e2d8; font-family: "SF Mono", "JetBrains Mono", "Cascadia Code", ui-monospace, Menlo, Consolas, monospace;
        font-size: 10.5px; letter-spacing: -0.015em; font-variant-numeric: tabular-nums;
        overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
      }

      /* Custom 3px Hairline Range Slider */
      input[type="range"] {
        -webkit-appearance: none; appearance: none;
        width: 100%; height: 14px; margin: 0; background: transparent; cursor: pointer; --pct: 0%;
      }
      input[type="range"]:focus { outline: none; }
      input[type="range"]::-webkit-slider-runnable-track {
        height: 3px; border-radius: 999px;
        background: linear-gradient(to right, var(--dk-accent) 0%, var(--dk-accent) var(--pct), rgba(255,255,255,0.12) var(--pct), rgba(255,255,255,0.12) 100%);
      }
      input[type="range"]::-webkit-slider-thumb {
        -webkit-appearance: none; appearance: none;
        width: 11px; height: 11px; margin-top: -4px; border-radius: 50%;
        background: #faf9f5; border: 2px solid var(--dk-accent);
        box-shadow: 0 1px 4px rgba(0,0,0,0.65); transition: transform 110ms ease, box-shadow 110ms ease;
      }
      input[type="range"]:hover::-webkit-slider-thumb, input[type="range"]:active::-webkit-slider-thumb {
        transform: scale(1.22); box-shadow: 0 0 0 3px rgba(240,90,43,0.26), 0 1px 4px rgba(0,0,0,0.65);
      }

      /* 28px Figma Scrub Cell */
      .scrub-cell {
        position: relative; display: flex; align-items: center; justify-content: space-between;
        gap: 6px; height: 28px; padding: 0 8px; border-radius: 7px; overflow: hidden;
        background: var(--dk-recessed); border: 1px solid var(--dk-border);
        box-shadow: inset 0 1px 2px rgba(0,0,0,0.35);
        cursor: ew-resize; user-select: none; transition: border-color 120ms, background 120ms;
      }
      .scrub-cell:hover { border-color: var(--dk-border-strong); background: rgba(4,5,7,0.72); }
      .scrub-cell:focus-within { border-color: var(--dk-accent); box-shadow: 0 0 0 2px rgba(240,90,43,0.18), inset 0 1px 2px rgba(0,0,0,0.35); cursor: text; }
      .scrub-bar {
        position: absolute; left: var(--fill-left, 0%); width: var(--fill-width, 0%); bottom: 0; height: 2px;
        background: var(--dk-accent); opacity: 0.72; pointer-events: none; border-radius: 0 1px 0 0; transition: opacity 120ms;
      }
      .scrub-cell:hover .scrub-bar, .scrub-cell:focus-within .scrub-bar { opacity: 1; }
      .scrub-lbl { font-size: 11px; color: var(--dk-muted); white-space: nowrap; flex-shrink: 0; }
      .scrub-val-wrap { display: flex; align-items: baseline; gap: 1px; min-width: 0; }
      .scrub-num {
        width: 38px; background: transparent !important; border: none !important; outline: none !important; padding: 0 !important;
        color: var(--dk-text); font-family: "SF Mono", "JetBrains Mono", "Cascadia Code", ui-monospace, Menlo, Consolas, monospace;
        font-size: 11px; letter-spacing: -0.015em; font-variant-numeric: tabular-nums; text-align: right; cursor: inherit;
      }
      .scrub-unit { font-size: 10px; color: var(--dk-dim); font-family: ui-monospace, monospace; pointer-events: none; }

      /* Single-Line Color Capsule + Checkerboard */
      .color-pill {
        display: flex; align-items: center; gap: 5px; height: 28px; min-width: 174px; padding: 3px 6px 3px 4px;
        background: var(--dk-recessed); border: 1px solid var(--dk-border); border-radius: 7px;
        flex: 0 0 auto; transition: border-color 120ms;
      }
      .color-pill:hover { border-color: var(--dk-border-strong); }
      .color-pill:focus-within { border-color: var(--dk-accent); }
      .swatch {
        position: relative; width: 20px; height: 20px; border-radius: 5px; overflow: hidden; flex-shrink: 0; cursor: pointer;
        background-color: #17191f;
        background-image:
          linear-gradient(45deg, rgba(255,255,255,0.12) 25%, transparent 25%),
          linear-gradient(-45deg, rgba(255,255,255,0.12) 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, rgba(255,255,255,0.12) 75%),
          linear-gradient(-45deg, transparent 75%, rgba(255,255,255,0.12) 75%);
        background-size: 8px 8px; background-position: 0 0, 0 4px, 4px -4px, -4px 0;
        box-shadow: inset 0 0 0 1px rgba(255,255,255,0.16), 0 0 0 1px rgba(0,0,0,0.45);
      }
      .swatch-fill { position: absolute; inset: 0; pointer-events: none; }
      .swatch input[type="color"] { position: absolute; inset: -4px; width: 30px; height: 30px; opacity: 0; cursor: pointer; border: none; padding: 0; }
      .color-hex {
        width: 72px !important; background: transparent !important; border: none !important; outline: none !important;
        padding: 0 !important; font-size: 11px !important; letter-spacing: -0.015em;
        font-family: "SF Mono", "JetBrains Mono", "Cascadia Code", ui-monospace, Menlo, Consolas, monospace !important;
        font-variant-numeric: tabular-nums; color: var(--dk-text);
      }
      .pill-sep { width: 1px; height: 14px; background: var(--dk-border); flex-shrink: 0; }
      .alpha-scrub {
        width: 34px; font-size: 10.5px; color: var(--dk-muted); text-align: right;
        font-family: ui-monospace, monospace; font-variant-numeric: tabular-nums; cursor: ew-resize; user-select: none;
      }
      .alpha-scrub:hover { color: var(--dk-text); }

      input[type="text"], textarea {
        width: 100%; min-width: 0; background: var(--dk-recessed); color: var(--dk-text);
        border: 1px solid var(--dk-border); border-radius: 7px; padding: 5px 8px;
        font-size: 11px; font-family: ui-monospace, monospace; outline: none; transition: border-color 120ms;
      }
      input[type="text"]:focus, textarea:focus { border-color: var(--dk-accent); }

      .seg {
        display: flex; gap: 2px; padding: 2px; margin-top: 4px;
        background: var(--dk-recessed); border: 1px solid var(--dk-border); border-radius: 7px;
      }
      .seg-btn {
        flex: 1; min-width: 0; padding: 4px 5px; border: none; border-radius: 5px;
        background: transparent; color: var(--dk-muted); font-size: 10.5px; font-weight: 500; cursor: pointer; transition: all 120ms;
      }
      .seg-btn:hover { color: var(--dk-text); }
      .seg-btn.active { background: rgba(255,255,255,0.095); color: #fff; box-shadow: inset 0 1px 0 rgba(255,255,255,0.10), 0 1px 2px rgba(0,0,0,0.45); }

      .mini-btn {
        background: var(--dk-surface); color: #e5e2d8; border: 1px solid var(--dk-border); border-radius: 5px;
        padding: 1px 5px; font-size: 10px; cursor: pointer; flex-shrink: 0; line-height: 1.3;
      }
      .mini-btn:hover { background: var(--dk-surface-hover); color: #fff; }
      .notice {
        background: rgba(245, 158, 11, 0.10); border: 1px solid rgba(245, 158, 11, 0.30); border-radius: 7px;
        padding: 5px 8px; display: flex; align-items: center; justify-content: space-between;
        font-size: 10.5px; color: #fde68a; margin-bottom: 6px;
      }

      .sel-badge {
        font-family: ui-monospace, monospace; font-size: 10.5px; background: var(--dk-recessed);
        border: 1px solid var(--dk-border); padding: 4px 6px; border-radius: 8px;
        display: flex; justify-content: space-between; align-items: center; gap: 5px; min-width: 0;
      }
      .sel-badge .btn-sm { border-radius: 5px; }
      .group-bar {
        display: flex; flex-direction: column; gap: 5px;
        padding: 6px 8px; border-radius: 8px;
        background: rgba(245, 158, 11, 0.08); border: 1px solid rgba(245, 158, 11, 0.30);
      }
      .group-head { display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; font-weight: 600; color: #fde68a; }
      .group-chips { display: flex; flex-wrap: wrap; gap: 4px; }
      .group-chip {
        display: inline-flex; align-items: center; gap: 4px; max-width: 140px;
        padding: 2px 6px; border-radius: 5px; font-family: ui-monospace, monospace; font-size: 10px;
        background: var(--dk-recessed); border: 1px solid var(--dk-border); color: var(--dk-text);
      }
      .group-chip span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .group-chip button {
        border: none; background: transparent; color: var(--dk-muted); cursor: pointer;
        padding: 0; font-size: 11px; line-height: 1;
      }
      .group-chip button:hover { color: #fca5a5; }
      .sim-row { display: flex; align-items: center; gap: 6px; font-size: 11px; color: #e5e2d8; cursor: pointer; }
      .sim-row code {
        font-family: "SF Mono", "JetBrains Mono", "Cascadia Code", ui-monospace, Menlo, Consolas, monospace;
        font-size: 10.5px; color: var(--dk-accent-text);
      }
      .seg-row { display: flex; flex-direction: column; gap: 2px; margin-top: 4px; }
      .seg-row .seg { margin-top: 0; }
      .seg-axis { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--dk-muted); padding-left: 2px; }
      .sel-text {
        display: flex; align-items: center; gap: 4px; overflow: hidden; text-overflow: ellipsis;
        white-space: nowrap; min-width: 0; flex: 1; color: var(--dk-dim);
      }
      .sel-leaf { color: var(--dk-accent-text); font-weight: 600; overflow: hidden; text-overflow: ellipsis; flex-shrink: 0; max-width: 120px; }
      .sel-dims { color: var(--dk-muted); font-size: 10px; font-variant-numeric: tabular-nums; flex-shrink: 0; }

      #simCheck {
        -webkit-appearance: none; appearance: none; width: 14px; height: 14px; border-radius: 4px; flex-shrink: 0; cursor: pointer;
        background: var(--dk-recessed); border: 1px solid rgba(255,255,255,0.22); display: inline-grid; place-items: center;
      }
      #simCheck:checked {
        background: var(--dk-accent); border-color: var(--dk-accent);
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='%23fff' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 6.2L5 8.7L9.5 3.5'/%3E%3C/svg%3E");
        background-size: 10px 10px; background-position: center; background-repeat: no-repeat;
      }

      .comment-card {
        background: var(--dk-surface); border: 1px solid var(--dk-border); border-radius: 8px;
        padding: 7px; display: flex; flex-direction: column; gap: 5px;
      }
      .comment-head { display: flex; justify-content: space-between; align-items: center; gap: 6px; font-size: 10.5px; color: #fcd34d; }
      .comment-sel { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; min-width: 0; font-family: ui-monospace, monospace; }

      .footer {
        position: relative; display: flex; align-items: center; gap: 6px;
        padding: 7px 11px 9px;
        background: rgba(7, 8, 10, 0.65);
        border-top: 1px solid var(--dk-border);
        border-radius: 0 0 13px 13px;
        flex-shrink: 0;
      }
      .btn {
        flex: 1; height: 30px; padding: 0 10px; border-radius: 7px;
        border: 1px solid var(--dk-border-strong); background: var(--dk-surface);
        box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);
        color: var(--dk-text); font-weight: 500; font-size: 11px; cursor: pointer; transition: all 120ms;
      }
      .btn:hover { background: var(--dk-surface-hover); }
      .btn-sm { height: 24px; padding: 0 8px; font-size: 10.5px; }

      .btn.btn-sync {
        flex: 0 1 auto; min-width: 0; padding: 0 8px;
        display: inline-flex; align-items: center; justify-content: center; gap: 5px;
        color: #d5d2c8;
      }
      .btn.btn-sync:hover { color: #fff; border-color: rgba(255, 255, 255, 0.22); }
      .btn.btn-sync:active { transform: translateY(0.5px); }
      .sync-lbl { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
      .soon-badge {
        flex-shrink: 0; padding: 1px 5px; border-radius: 999px;
        background: rgba(255, 255, 255, 0.055); border: 1px solid rgba(255, 255, 255, 0.11);
        color: var(--dk-muted); font-size: 9.5px; font-weight: 600; line-height: 1.3;
        letter-spacing: 0.01em; white-space: nowrap;
      }

      /* Primary Titanium Split-Dropdown Capsule */
      .export-split {
        position: relative; flex: 1 1 0; min-width: 0; height: 30px;
        display: flex; align-items: stretch; border-radius: 7px;
        background: linear-gradient(180deg, #faf9f5 0%, #e6e3da 100%);
        border: 1px solid rgba(244, 242, 236, 0.72);
        box-shadow: inset 0 1px 0 #ffffff, 0 1px 3px rgba(0, 0, 0, 0.45);
      }
      .split-main, .split-toggle {
        border: none; background: transparent; color: #0c0d10;
        font-family: inherit; cursor: pointer; transition: background 110ms ease;
      }
      .split-main:hover, .split-toggle:hover { background: rgba(255, 255, 255, 0.38); }
      .split-main:active, .split-toggle:active { background: rgba(12, 13, 16, 0.10); }
      .split-main:focus-visible, .split-toggle:focus-visible { outline: 2px solid var(--dk-accent); outline-offset: -2px; }
      .split-main {
        flex: 1 1 auto; min-width: 0; padding: 0 8px; border-radius: 6px 0 0 6px;
        display: flex; align-items: center; justify-content: center;
        font-size: 11px; font-weight: 600; letter-spacing: -0.01em;
      }
      .split-lbl { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-width: 0; }
      .split-div { width: 1px; flex: 0 0 1px; margin: 4px 0; background: rgba(12, 13, 16, 0.20); pointer-events: none; }
      .split-toggle {
        flex: 0 0 26px; width: 26px; padding: 0; border-radius: 0 6px 6px 0;
        display: inline-flex; align-items: center; justify-content: center;
      }
      .split-toggle svg { transition: transform 140ms ease; }
      .export-split.open .split-toggle { background: rgba(12, 13, 16, 0.12); }
      .export-split.open .split-toggle svg { transform: rotate(180deg); }

      @keyframes dcdMenuIn {
        from { opacity: 0; transform: translateY(4px) scale(0.98); }
        to   { opacity: 1; transform: translateY(0) scale(1); }
      }
      .export-menu {
        position: absolute; bottom: calc(100% + 6px); right: 0; z-index: 30;
        min-width: 214px; max-width: calc(100vw - 32px); padding: 4px;
        display: flex; flex-direction: column; gap: 2px; border-radius: 10px;
        background: rgba(18, 19, 24, 0.98); border: 1px solid var(--dk-border-strong);
        box-shadow: 0 -10px 32px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(0, 0, 0, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        backdrop-filter: blur(18px);
        animation: dcdMenuIn 120ms cubic-bezier(0.16, 1, 0.3, 1);
      }
      .export-menu[hidden] { display: none !important; }
      .export-opt {
        display: flex; align-items: center; gap: 7px; width: 100%; height: 28px; padding: 0 8px;
        border: none; border-radius: 6px; background: transparent; color: #d5d2c8;
        font-family: inherit; font-size: 11px; font-weight: 500; text-align: left; cursor: pointer;
        transition: background 100ms, color 100ms;
      }
      .export-opt:hover, .export-opt:focus-visible { background: var(--dk-surface-hover); color: #fff; outline: none; }
      .export-opt.active { background: var(--dk-accent-soft); color: #fff; }
      .opt-check {
        width: 12px; height: 12px; display: inline-flex; align-items: center; justify-content: center;
        flex-shrink: 0; color: var(--dk-accent-text); opacity: 0;
      }
      .export-opt.active .opt-check { opacity: 1; }
      .opt-label { flex: 1; min-width: 0; white-space: nowrap; }
      .export-opt.active .opt-label { font-weight: 600; }
      .opt-hint {
        flex-shrink: 0; padding: 1px 5px; border-radius: 4px;
        background: var(--dk-recessed); border: 1px solid var(--dk-border); color: var(--dk-muted);
        font-family: "SF Mono", "JetBrains Mono", ui-monospace, monospace; font-size: 9.5px; letter-spacing: -0.01em;
      }
      .export-opt.active .opt-hint { border-color: var(--dk-accent-border); color: var(--dk-accent-text); }

      .status {
        position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(100% + 8px); top: auto; z-index: 20; pointer-events: none;
        width: max-content; max-width: calc(100% - 20px); padding: 4px 11px; border-radius: 999px;
        text-align: center; font-size: 10.5px; font-weight: 500;
        background: #181816; border: 1px solid rgba(240, 90, 43, 0.45); color: #f4f2ec;
        box-shadow: 0 10px 26px rgba(0,0,0,0.72); backdrop-filter: blur(10px);
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        transition: opacity 150ms ease, transform 150ms ease;
      }
      .status:empty { opacity: 0; transform: translate(-50%, 4px); }
    </style>

    <div class="dock" id="dock">
      <div class="header" id="dragHandle">
        <div class="title"><button class="logo-btn" id="logoBtn" type="button" tabindex="-1" aria-label="Control Dock"><span class="logo-face">${SVG.logo}</span><span class="logo-close">${SVG.close}</span></button><span>Control Dock</span></div>
        <div class="header-actions">
          <button class="tool-pill" id="pickBtn" title="Pick element">${SVG.pick}<span>Pick</span></button>
          <button class="tool-pill" id="commentBtn" title="Pin a note">${SVG.note}<span>Note</span></button>
          <span class="hdr-sep"></span>
          <button class="ghost-icon-btn" id="mesurerBtn" title="Toggle Measurer">${SVG.ruler}</button>
          <button class="ghost-icon-btn" id="undoBtn" title="Undo (Ctrl+Z)">${SVG.undo}</button>
          <button class="ghost-icon-btn" id="resetBtn" title="Reset all changes">${SVG.reset}</button>
          <button class="ghost-icon-btn" id="collapseBtn" title="Collapse (Ctrl+Shift+D)">${SVG.collapse}</button>
        </div>
      </div>
      <div class="tabs">
        <div class="tab active" data-tab="tokens">Tokens</div>
        <div class="tab" data-tab="element">Element</div>
        <div class="tab" data-tab="mods">Mods</div>
        <div class="tab" data-tab="comments">Notes</div>
      </div>
      <div class="body" id="body"></div>
      <div class="footer">
        <button class="btn btn-sync" id="syncBtn" type="button" title="Sync edits to local dev server (Extension sync coming soon)">
          <span class="sync-lbl">Sync to Code</span>
          <span class="soon-badge">Coming Soon</span>
        </button>
        <div class="export-split" id="exportSplit">
          <button class="split-main" id="copyBtn" type="button" title="Copy AI Handoff to clipboard">
            <span class="split-lbl" id="copyBtnLabel">AI Handoff</span>
          </button>
          <span class="split-div" aria-hidden="true"></span>
          <button
            class="split-toggle"
            id="exportMenuBtn"
            type="button"
            aria-label="Choose export format"
            aria-haspopup="menu"
            aria-expanded="false"
            aria-controls="exportMenu"
            title="Switch export format"
          >${SVG.chev}</button>
          <div class="export-menu" id="exportMenu" role="menu" aria-label="Export format" hidden>
            <button class="export-opt active" type="button" role="menuitemradio" aria-checked="true" data-fmt="ai-handoff">
              <span class="opt-check" aria-hidden="true">${SVG.check}</span>
              <span class="opt-label">AI Handoff</span>
              <span class="opt-hint">.md</span>
            </button>
            <button class="export-opt" type="button" role="menuitemradio" aria-checked="false" data-fmt="css-patch">
              <span class="opt-check" aria-hidden="true">${SVG.check}</span>
              <span class="opt-label">CSS code</span>
              <span class="opt-hint">.css</span>
            </button>
            <button class="export-opt" type="button" role="menuitemradio" aria-checked="false" data-fmt="tailwind">
              <span class="opt-check" aria-hidden="true">${SVG.check}</span>
              <span class="opt-label">Tailwind Hints</span>
              <span class="opt-hint">@theme</span>
            </button>
            <button class="export-opt" type="button" role="menuitemradio" aria-checked="false" data-fmt="dtcg-json">
              <span class="opt-check" aria-hidden="true">${SVG.check}</span>
              <span class="opt-label">W3C DTCG JSON</span>
              <span class="opt-hint">$value</span>
            </button>
          </div>
        </div>
      </div>
      <div class="status" id="status"></div>
    </div>
  `;

  const EXPORT_FORMATS = [
    { id: "ai-handoff", label: "AI Handoff",     hint: ".md" },
    { id: "css-patch",  label: "CSS code",       hint: ".css" },
    { id: "tailwind",   label: "Tailwind Hints", hint: "@theme" },
    { id: "dtcg-json",  label: "W3C DTCG JSON",  hint: "$value" },
  ];

  const dockEl = shadow.getElementById("dock");
  const bodyEl = shadow.getElementById("body");
  const statusEl = shadow.getElementById("status");
  const pickBtn = shadow.getElementById("pickBtn");
  const commentBtn = shadow.getElementById("commentBtn");
  const mesurerBtn = shadow.getElementById("mesurerBtn");
  const collapseBtn = shadow.getElementById("collapseBtn");
  const copyBtn = shadow.getElementById("copyBtn");
  const copyBtnLabel = shadow.getElementById("copyBtnLabel");
  const exportSplit = shadow.getElementById("exportSplit");
  const exportMenuBtn = shadow.getElementById("exportMenuBtn");
  const exportMenu = shadow.getElementById("exportMenu");
  const exportOpts = Array.from(exportMenu.querySelectorAll(".export-opt"));
  const notesTab = shadow.querySelector('[data-tab="comments"]');
  const modsTab = shadow.querySelector('[data-tab="mods"]');

  const setStatus = (msg, tone = false) => {
    const isErr = tone === true || tone === "err";
    const isInfo = tone === "info";
    statusEl.style.color = isErr ? "#fca5a5" : isInfo ? "#e5e2d8" : "#f4f2ec";
    statusEl.style.borderColor = isErr
      ? "rgba(248, 113, 113, 0.52)"
      : isInfo
        ? "rgba(245, 158, 11, 0.44)"
        : "rgba(240, 90, 43, 0.48)";
    const formatted = isErr ? `! ${msg}` : isInfo ? msg : `✓ ${msg}`;
    statusEl.textContent = formatted;
    statusEl.title = formatted;
    setTimeout(() => { if (statusEl.textContent === formatted) { statusEl.textContent = ""; statusEl.title = ""; } }, 3200);
  };

  const getExportMeta = (id = state.exportFormat) =>
    EXPORT_FORMATS.find((f) => f.id === id) || EXPORT_FORMATS[0];

  const isExportMenuOpen = () => !exportMenu.hidden;

  const setExportFormat = (fmtId) => {
    const meta = getExportMeta(fmtId);
    state.exportFormat = meta.id;
    copyBtnLabel.textContent = meta.label;
    copyBtn.title = `Copy ${meta.label} to clipboard (adds a PNG of the selected element)`;
    exportOpts.forEach((opt) => {
      const active = opt.dataset.fmt === meta.id;
      opt.classList.toggle("active", active);
      opt.setAttribute("aria-checked", String(active));
    });
  };

  const openExportMenu = (focusActive = false) => {
    exportMenu.hidden = false;
    exportSplit.classList.add("open");
    exportMenuBtn.setAttribute("aria-expanded", "true");
    if (focusActive) {
      const activeOpt = exportOpts.find((o) => o.dataset.fmt === state.exportFormat) || exportOpts[0];
      activeOpt?.focus();
    }
  };

  const closeExportMenu = (returnFocus = false) => {
    if (exportMenu.hidden) return;
    exportMenu.hidden = true;
    exportSplit.classList.remove("open");
    exportMenuBtn.setAttribute("aria-expanded", "false");
    if (returnFocus) exportMenuBtn.focus();
  };

  // --- Overlays & Pins ---
  const isDockOwnedNode = (node) => {
    if (!node || node.nodeType !== 1) return false;
    if (host.contains(node)) return true;
    if (node.id === "dcd-mesurer-host" || String(node.id || "").startsWith("__dcd-")) return true;
    return Boolean(node.closest?.("[data-dcd-overlay], #dcd-mesurer-host, [data-mesurer-root]"));
  };
  const makeBox = (border, bg) => {
    const d = document.createElement("div");
    d.setAttribute("data-dcd-overlay", "true");
    Object.assign(d.style, {
      position: "fixed", pointerEvents: "none", zIndex: "2147483645",
      border, background: bg, borderRadius: "4px", display: "none",
    });
    document.documentElement.appendChild(d);
    return d;
  };
  const hoverBox = makeBox("2px dashed #f05a2b", "rgba(240, 90, 43, 0.08)");
  const selectBox = makeBox("2px solid #f59e0b", "transparent");
  const multiSelectBoxes = [];

  const getMultiSelectBox = (idx) => {
    if (!multiSelectBoxes[idx]) {
      const box = makeBox("2px solid #f59e0b", "rgba(245, 158, 11, 0.08)");
      const tag = document.createElement("span");
      tag.textContent = String(idx + 1);
      Object.assign(tag.style, {
        position: "absolute", left: "-1px", top: "-15px",
        padding: "0 5px", height: "15px", lineHeight: "15px",
        borderRadius: "4px 4px 0 0", background: "#f59e0b", color: "#0c0d10",
        fontFamily: "ui-monospace, monospace", fontSize: "9.5px", fontWeight: "700",
      });
      box.appendChild(tag);
      multiSelectBoxes[idx] = box;
    }
    return multiSelectBoxes[idx];
  };

  const updateOverlays = () => {
    const collapsed = dockEl.classList.contains("collapsed");
    state.selectedEls = state.selectedEls.filter((n) => n && document.contains(n));
    if (state.selectedEl && !document.contains(state.selectedEl)) {
      state.selectedEl = state.selectedEls[0] || null;
    }
    const useMulti = !collapsed && state.selectedEls.length > 1;
    if (collapsed || useMulti || !state.selectedEl || !document.contains(state.selectedEl)) {
      selectBox.style.display = "none";
    } else {
      const r = state.selectedEl.getBoundingClientRect();
      Object.assign(selectBox.style, {
        display: "block", left: `${r.left}px`, top: `${r.top}px`,
        width: `${r.width}px`, height: `${r.height}px`,
      });
    }
    multiSelectBoxes.forEach((b) => { b.style.display = "none"; });
    if (useMulti) {
      state.selectedEls.forEach((node, idx) => {
        const r = node.getBoundingClientRect();
        const box = getMultiSelectBox(idx);
        Object.assign(box.style, {
          display: "block", left: `${r.left}px`, top: `${r.top}px`,
          width: `${r.width}px`, height: `${r.height}px`,
        });
      });
    }
    state.comments.forEach((c) => {
      if (collapsed || !document.contains(c.el)) {
        c.pinEl.style.display = "none";
      } else {
        const r = c.el.getBoundingClientRect();
        Object.assign(c.pinEl.style, {
          display: "flex",
          left: `${Math.min(window.innerWidth - 24, Math.max(4, r.right - 10))}px`,
          top: `${Math.min(window.innerHeight - 24, Math.max(4, r.top - 10))}px`,
        });
      }
    });
    renderDistanceOverlay();
  };

  // --- Toggle Measurer (embedded ibelick/mesurer without Comments, MIT License) ---
  let mesurerLoading = false;
  const resolveMesurerUrl = () => {
    if (explicitScriptSrc) {
      try { return new URL("mesurer-bundle.js", explicitScriptSrc).href; } catch {}
    }
    if (location.protocol === "http:" || location.protocol === "https:") {
      try { return new URL("mesurer-bundle.js", location.href).href; } catch {}
    }
    return `${SCRIPT_ORIGIN}/mesurer-bundle.js`;
  };

  const loadAndToggleMesurer = async () => {
    if (window.__DCD_MESURER__) {
      window.__DCD_MESURER__.toggle();
      return;
    }
    if (mesurerLoading) return;
    mesurerLoading = true;
    try {
      const isExtensionContext = typeof chrome !== "undefined" && Boolean(chrome?.runtime?.id) && typeof chrome?.runtime?.sendMessage === "function";
      if (isExtensionContext) {
        const resp = await chrome.runtime.sendMessage({ type: "DCD_LOAD_MESURER" });
        if (!resp?.ok) throw new Error(resp?.error || "Failed to load Measurer");
        if (typeof window.__DCD_MESURER__?.open !== "function") throw new Error("Measurer failed to initialize");
        window.__DCD_MESURER__.open();
        return;
      }
      await new Promise((resolve, reject) => {
        const s = document.createElement("script");
        s.src = resolveMesurerUrl();
        s.onload = () => { s.remove(); resolve(); };
        s.onerror = () => { s.remove(); reject(new Error("Measurer blocked by CSP or network")); };
        (document.head || document.documentElement).appendChild(s);
      });
      if (typeof window.__DCD_MESURER__?.open !== "function") throw new Error("Measurer failed to initialize");
      window.__DCD_MESURER__.open();
    } catch (err) {
      setStatus(err?.message || "Could not launch Measurer", true);
    } finally {
      mesurerLoading = false;
    }
  };

  window.addEventListener("dcd-mesurer:state", (e) => {
    state.mesurerOpen = Boolean(e.detail?.open);
    if (!state.mesurerOpen) {
      state.undoStack = state.undoStack.filter((entry) => entry?.source !== "mesurer");
    }
    mesurerBtn.classList.toggle("mesurer-active", state.mesurerOpen);
    renderDistanceOverlay();
  });

  window.addEventListener("dcd-mesurer:history-push", () => {
    state.undoStack.push({
      coalesceKey: null,
      ts: Date.now(),
      source: "mesurer",
      undo: () => Boolean(window.__DCD_MESURER__?.undo?.()),
    });
    if (state.undoStack.length > 80) state.undoStack.shift();
  });

  window.addEventListener("dcd-mesurer:reset-all", () => {
    clearSessionTweaksToPristine({ skipMesurerReset: true });
    if (state.modVault.status === "active") {
      state.modVault.status = "paused";
    }
    render();
    setStatus("Reset all changes");
  });

  mesurerBtn.addEventListener("click", () => {
    void loadAndToggleMesurer();
  });

  // --- Alt-Hover Pixel Distance Overlays (inspired by ibelick/mesurer, MIT License) ---
  const measureOverlay = document.createElement("div");
  measureOverlay.id = "__dcd-measure-overlay";
  measureOverlay.setAttribute("data-dcd-overlay", "true");
  Object.assign(measureOverlay.style, {
    position: "fixed", inset: "0", pointerEvents: "none", zIndex: "2147483645", display: "none",
  });
  document.documentElement.appendChild(measureOverlay);

  const addMeasureOutline = (rect, color) => {
    const box = document.createElement("div");
    Object.assign(box.style, {
      position: "fixed", left: `${rect.left}px`, top: `${rect.top}px`,
      width: `${rect.width}px`, height: `${rect.height}px`,
      border: `1px dashed ${color}`, borderRadius: "2px", pointerEvents: "none",
    });
    measureOverlay.appendChild(box);
  };

  const addMeasureLine = (x1, y1, x2, y2, pxVal, color = "#f05a2b") => {
    const dist = Math.round(pxVal);
    if (dist <= 0) return;
    const horiz = Math.abs(y2 - y1) < 1;
    const line = document.createElement("div");
    Object.assign(line.style, {
      position: "fixed",
      left: `${Math.min(x1, x2)}px`,
      top: `${Math.min(y1, y2)}px`,
      width: horiz ? `${Math.max(1, Math.abs(x2 - x1))}px` : "1px",
      height: horiz ? "1px" : `${Math.max(1, Math.abs(y2 - y1))}px`,
      background: color,
      pointerEvents: "none",
    });
    const pill = document.createElement("span");
    pill.className = "dcd-measure-pill";
    pill.textContent = `${dist}px`;
    Object.assign(pill.style, {
      position: "fixed",
      left: `${Math.round((x1 + x2) / 2)}px`,
      top: `${Math.round((y1 + y2) / 2)}px`,
      transform: "translate(-50%, -50%)",
      padding: "1px 5px", borderRadius: "4px",
      background: "#0c0d10", border: `1px solid ${color}`, color: "#f4f2ec",
      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
      fontSize: "10px", fontWeight: "600", lineHeight: "1.3", fontVariantNumeric: "tabular-nums",
      whiteSpace: "nowrap", boxShadow: "0 2px 6px rgba(0,0,0,0.5)",
    });
    measureOverlay.append(line, pill);
  };

  const renderDistanceOverlay = () => {
    if (!state.altPressed || dockEl.classList.contains("collapsed") || window.__DCD_MESURER__?.isOpen?.()) {
      measureOverlay.style.display = "none";
      measureOverlay.innerHTML = "";
      return;
    }
    const sel = state.selectedEl && document.contains(state.selectedEl) ? state.selectedEl : null;
    const hov = state.hoveredEl && document.contains(state.hoveredEl) ? state.hoveredEl : null;
    const primary = sel || hov;
    if (!primary) {
      measureOverlay.style.display = "none";
      measureOverlay.innerHTML = "";
      return;
    }

    measureOverlay.innerHTML = "";
    measureOverlay.style.display = "block";
    const rA = primary.getBoundingClientRect();

    if (sel && hov && sel !== hov) {
      const rB = hov.getBoundingClientRect();
      addMeasureOutline(rB, "#38bdf8");
      const aInsideB = rA.left >= rB.left && rA.right <= rB.right && rA.top >= rB.top && rA.bottom <= rB.bottom;
      const bInsideA = rB.left >= rA.left && rB.right <= rA.right && rB.top >= rA.top && rB.bottom <= rA.bottom;

      if (aInsideB || bInsideA) {
        const inner = aInsideB ? rA : rB;
        const outer = aInsideB ? rB : rA;
        const midX = inner.left + inner.width / 2;
        const midY = inner.top + inner.height / 2;
        addMeasureLine(midX, outer.top, midX, inner.top, inner.top - outer.top, "#38bdf8");
        addMeasureLine(midX, inner.bottom, midX, outer.bottom, outer.bottom - inner.bottom, "#38bdf8");
        addMeasureLine(outer.left, midY, inner.left, midY, inner.left - outer.left, "#38bdf8");
        addMeasureLine(inner.right, midY, outer.right, midY, outer.right - inner.right, "#38bdf8");
      } else {
        const overlapY = Math.max(rA.top, rB.top) < Math.min(rA.bottom, rB.bottom)
          ? (Math.max(rA.top, rB.top) + Math.min(rA.bottom, rB.bottom)) / 2
          : rA.top + rA.height / 2;
        const overlapX = Math.max(rA.left, rB.left) < Math.min(rA.right, rB.right)
          ? (Math.max(rA.left, rB.left) + Math.min(rA.right, rB.right)) / 2
          : rA.left + rA.width / 2;

        if (rB.left >= rA.right) addMeasureLine(rA.right, overlapY, rB.left, overlapY, rB.left - rA.right);
        else if (rA.left >= rB.right) addMeasureLine(rB.right, overlapY, rA.left, overlapY, rA.left - rB.right);
        if (rB.top >= rA.bottom) addMeasureLine(overlapX, rA.bottom, overlapX, rB.top, rB.top - rA.bottom);
        else if (rA.top >= rB.bottom) addMeasureLine(overlapX, rB.bottom, overlapX, rA.top, rA.top - rB.bottom);
      }
      return;
    }

    addMeasureOutline(rA, "#f05a2b");
    const parent = primary.parentElement && primary.parentElement !== document.documentElement
      ? primary.parentElement.getBoundingClientRect()
      : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const midX = rA.left + rA.width / 2;
    const midY = rA.top + rA.height / 2;
    addMeasureLine(midX, parent.top, midX, rA.top, rA.top - parent.top);
    addMeasureLine(midX, rA.bottom, midX, parent.bottom, parent.bottom - rA.bottom);
    addMeasureLine(parent.left, midY, rA.left, midY, rA.left - parent.left);
    addMeasureLine(rA.right, midY, parent.right, midY, parent.right - rA.right);
  };
  window.addEventListener("scroll", updateOverlays, true);
  window.addEventListener("resize", updateOverlays);

  // --- Draggable + Gesture tracking ---
  let drag = null;
  shadow.getElementById("dragHandle").addEventListener("mousedown", (e) => {
    if (e.target.closest("button:not(#logoBtn)")) return;
    const rect = dockEl.getBoundingClientRect();
    drag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top, w: rect.width, h: rect.height };
    dockEl.style.right = "auto";
    dockEl.style.bottom = "auto";
    dockEl.style.left = `${rect.left}px`;
    dockEl.style.top = `${rect.top}px`;
  });
  window.addEventListener("mousemove", (e) => {
    if (!drag) return;
    const maxX = Math.max(0, window.innerWidth - drag.w);
    const maxY = Math.max(0, window.innerHeight - drag.h);
    dockEl.style.left = `${Math.min(maxX, Math.max(0, e.clientX - drag.dx))}px`;
    dockEl.style.top = `${Math.min(maxY, Math.max(0, e.clientY - drag.dy))}px`;
  });
  window.addEventListener("mouseup", () => { drag = null; });

  shadow.addEventListener("pointerdown", () => {
    state.activeDrag = true;
    state.gestureSeq++;
  });
  const endDrag = () => { state.activeDrag = false; };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  // --- Element Style / Attr / Text Mutations ---
  const mutateElementStyles = (el, propMap, alsoSimilar = false, coalescePropKey = null) => {
    const groupMode = !alsoSimilar && state.selectedEls.length > 1 && state.selectedEls.includes(el);
    const targets = alsoSimilar
      ? Array.from(document.querySelectorAll(getBroadSelector(el)))
      : groupMode
        ? state.selectedEls.filter((n) => document.contains(n))
        : [el];
    targets.forEach(ensureSnapshot);
    const keys = coalescePropKey || Object.keys(propMap).sort().join(",");
    const primarySel = alsoSimilar ? getBroadSelector(el) : groupMode ? `group:${targets.length}` : getUniqueSelector(el);
    const coalesceKey = `${state.gestureSeq}:${primarySel}:${keys}`;

    const slotSelectors = alsoSimilar
      ? [getBroadSelector(el)]
      : Array.from(new Set(targets.map((t) => getUniqueSelector(t))));
    const prevSlots = slotSelectors.map((s) => [s, cloneSlot(state.elementOverrides.get(s))]);

    const prevPerTarget = targets.map((t) => {
      const saved = {};
      for (const p of Object.keys(propMap)) saved[p] = t.style[p];
      const detached = detachConflictingComputedTokens(t, propMap);
      return [t, saved, detached];
    });

    targets.forEach((t) => {
      for (const [p, v] of Object.entries(propMap)) t.style[p] = v;
    });
    slotSelectors.forEach((s) => {
      const prev = state.elementOverrides.get(s);
      setOverrideSlot(s, { styles: propMap, applyAll: alsoSimilar || prev?.applyAll });
    });
    pushCoalescedUndo(coalesceKey, () => () => {
      prevPerTarget.forEach(([t, saved, detached]) => {
        for (const [p, v] of Object.entries(saved)) t.style[p] = v;
        if (detached.length) {
          state.internalMutationDepth++;
          try {
            const cur = (t.getAttribute("data-dcd") || "").split(/\s+/).filter(Boolean);
            t.setAttribute("data-dcd", Array.from(new Set([...cur, ...detached])).join(" "));
          } finally { state.internalMutationDepth--; }
        }
      });
      prevSlots.forEach(([s, slot]) => restoreOverrideSlot(s, slot));
    });
    updateOverlays();
  };

  const mutateElementAttr = (el, attr, val) => {
    ensureSnapshot(el);
    const sel = getUniqueSelector(el);
    const prevSlot = cloneSlot(state.elementOverrides.get(sel));
    const had = el.hasAttribute(attr);
    const prevVal = had ? el.getAttribute(attr) : null;
    if (val === null) el.removeAttribute(attr);
    else el.setAttribute(attr, val);
    setOverrideSlot(sel, { attrs: { [attr]: val } });
    pushCoalescedUndo(`${state.gestureSeq}:${sel}:attr:${attr}`, () => () => {
      if (!had || prevVal === null) el.removeAttribute(attr);
      else el.setAttribute(attr, prevVal);
      restoreOverrideSlot(sel, prevSlot);
    });
  };

  const mutateElementText = (el, newText) => {
    ensureSnapshot(el);
    const sel = getUniqueSelector(el);
    const prevSlot = cloneSlot(state.elementOverrides.get(sel));
    const directNodes = getDirectNonEmptyTextNodes(el);
    if (el.children.length > 0 && directNodes.length > 0) {
      const node = directNodes[0];
      const prevNodeVal = node.nodeValue;
      node.nodeValue = newText;
      setOverrideSlot(sel, { text: newText });
      pushCoalescedUndo(`${state.gestureSeq}:${sel}:text`, () => () => {
        node.nodeValue = prevNodeVal;
        restoreOverrideSlot(sel, prevSlot);
      });
    } else if (el.children.length === 0) {
      const prevText = el.textContent;
      el.textContent = newText;
      setOverrideSlot(sel, { text: newText });
      pushCoalescedUndo(`${state.gestureSeq}:${sel}:text`, () => () => {
        el.textContent = prevText;
        restoreOverrideSlot(sel, prevSlot);
      });
    }
  };

  // --- Token Mutation (In-place 60fps during drag) ---
  const syncSliderTrack = (sl, val) => {
    const min = parseFloat(sl.min) || 0;
    const max = parseFloat(sl.max) || 100;
    const pct = ((val - min) / (max - min || 1)) * 100;
    sl.style.setProperty("--pct", `${Math.min(100, Math.max(0, pct))}%`);
  };

  const syncTokenRowsInDom = (key) => {
    const meta = state.tokens[key];
    if (!meta) return;
    const mod = isTokenModified(key);
    shadow.querySelectorAll(`[data-token-key="${CSS.escape(key)}"]`).forEach((row) => {
      const valEl = row.querySelector(".val-pill");
      if (valEl) valEl.textContent = meta.unit ? `${meta.value}${meta.unit}` : String(meta.value);
      const dot = row.querySelector(".mod-dot");
      if (dot) dot.style.display = mod ? "inline-block" : "none";
      const rst = row.querySelector(".tok-reset");
      if (rst) rst.style.display = mod ? "inline-flex" : "none";
      const range = row.querySelector('input[type="range"]');
      if (range) {
        if (range.value !== String(meta.value)) range.value = String(meta.value);
        syncSliderTrack(range, Number(meta.value));
      }
      const text = row.querySelector('input[type="text"]');
      if (text && shadow.activeElement !== text) text.value = String(meta.value);
      const colInfo = parseColorInfo(meta.value);
      const picker = row.querySelector('input[type="color"]');
      if (picker) picker.value = colInfo.hex;
      const sw = row.querySelector(".swatch-fill");
      if (sw) sw.style.background = colInfo.transparent ? "transparent" : colInfo.norm;
    });
  };

  const mutateToken = (key, newValue, refreshGroups = false) => {
    const meta = state.tokens[key];
    if (!meta) return;
    const prevVal = meta.value;
    const init = state.initialTokens[key];
    const wasModified = isTokenModified(key);
    meta.value = newValue;

    if (!state.fromServer && meta.kind !== "computed" && init && String(init.value) === String(newValue)) {
      clearTokenOverride(key, meta);
    } else {
      applyToken(key, meta);
    }

    pushCoalescedUndo(`${state.gestureSeq}:tok:${key}`, () => () => {
      meta.value = prevVal;
      if (!state.fromServer && meta.kind !== "computed" && init && String(init.value) === String(prevVal)) {
        clearTokenOverride(key, meta);
      } else {
        applyToken(key, meta);
      }
    });
    syncTokenRowsInDom(key);

    if (refreshGroups && (wasModified !== isTokenModified(key) || state.activePill === "modified")) {
      const prevScroll = bodyEl.scrollTop;
      render();
      bodyEl.scrollTop = prevScroll;
    }
  };

  // --- UI Primitive Builders ---
  const calcBipolarBar = (v, min, max) => {
    const span = max - min || 1;
    const zero = min < 0 && max > 0 ? ((0 - min) / span) * 100 : 0;
    const pct = Math.min(100, Math.max(0, ((v - min) / span) * 100));
    return { left: Math.min(zero, pct), width: Math.abs(pct - zero) };
  };

  const makeScrubCell = ({ label, val, min, max, step = 1, unit = "", onInput }) => {
    const cell = document.createElement("div");
    cell.className = "scrub-cell";
    let cur = Number(val) || 0;
    let dynMin = Math.min(min, cur);
    let dynMax = Math.max(max, cur);
    const dec = (String(step).split(".")[1] || "").length;
    const roundStep = (n) => Math.round(n / step) * step;
    const fmt = (n) => Number(n.toFixed(dec));

    cell.innerHTML = `
      <span class="scrub-lbl">${escHtml(label)}</span>
      <span class="scrub-val-wrap">
        <input class="scrub-num" type="text" inputmode="decimal" value="${fmt(cur)}" aria-label="${escHtml(label)}" />
        ${unit ? `<span class="scrub-unit">${escHtml(unit)}</span>` : ""}
      </span>
      <div class="scrub-bar"></div>
    `;
    const numIn = cell.querySelector(".scrub-num");
    const bar = cell.querySelector(".scrub-bar");

    const syncBar = (v) => {
      dynMin = Math.min(dynMin, v);
      dynMax = Math.max(dynMax, v);
      const { left, width } = calcBipolarBar(v, dynMin, dynMax);
      bar.style.setProperty("--fill-left", `${left}%`);
      bar.style.setProperty("--fill-width", `${width}%`);
    };
    syncBar(cur);

    let startX = 0, startVal = cur, moved = false, dragging = false;
    cell.addEventListener("pointerdown", (e) => {
      if (shadow.activeElement === numIn) return;
      dragging = true; moved = false; startX = e.clientX; startVal = cur;
      try { cell.setPointerCapture(e.pointerId); } catch {}
    });
    cell.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) < 3) return;
      moved = true;
      e.preventDefault();
      const mult = e.shiftKey ? 0.2 : 1;
      const raw = startVal + (dx / 140) * (dynMax - dynMin) * mult;
      cur = fmt(Math.min(dynMax, Math.max(dynMin, roundStep(raw))));
      numIn.value = String(cur);
      syncBar(cur);
      onInput(cur);
    });
    cell.addEventListener("pointerup", (e) => {
      if (!dragging) return;
      dragging = false;
      try { cell.releasePointerCapture(e.pointerId); } catch {}
      if (!moved) { numIn.focus(); numIn.select(); }
    });
    numIn.addEventListener("keydown", (e) => {
      if (e.key === "Enter") numIn.blur();
      if (e.key === "Escape") { numIn.value = String(cur); numIn.blur(); }
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        cur = fmt(roundStep(cur + (e.key === "ArrowUp" ? 1 : -1) * step * (e.shiftKey ? 10 : 1)));
        numIn.value = String(cur);
        syncBar(cur);
        onInput(cur);
      }
    });
    numIn.addEventListener("change", () => {
      const parsed = parseFloat(numIn.value);
      if (!Number.isFinite(parsed)) { numIn.value = String(cur); return; }
      cur = fmt(parsed);
      numIn.value = String(cur);
      syncBar(cur);
      onInput(cur);
    });
    return cell;
  };

  const makeSliderRow = ({ label, val, min, max, step = 1, unit = "", onInput }) => {
    const row = document.createElement("div");
    row.className = "row";
    const dynMax = Math.max(max, val);
    const dynMin = Math.min(min, val);
    row.innerHTML = `<div class="row-top"><span class="label">${escHtml(label)}</span><span class="val-pill">${escHtml(val + unit)}</span></div><input type="range" min="${dynMin}" max="${dynMax}" step="${step}" value="${val}" />`;
    const sl = row.querySelector("input");
    const vs = row.querySelector(".val-pill");
    syncSliderTrack(sl, val);
    sl.addEventListener("input", (e) => {
      const v = parseFloat(e.target.value);
      vs.textContent = `${v}${unit}`;
      syncSliderTrack(sl, v);
      onInput(v);
    });
    return row;
  };

  const makeElSection = (id, titleText) => {
    const sec = document.createElement("div");
    sec.className = "section";
    const isCol = state.collapsedElSections.has(id);
    const head = document.createElement("div");
    head.className = "group-head";
    head.innerHTML = `<span class="group-left"><span class="chev ${isCol ? "col" : ""}">${SVG.chev}</span><span class="group-title">${escHtml(titleText)}</span></span>`;
    const inner = document.createElement("div");
    if (isCol) inner.style.display = "none";
    head.addEventListener("click", () => {
      if (state.collapsedElSections.has(id)) state.collapsedElSections.delete(id);
      else state.collapsedElSections.add(id);
      const nowCol = state.collapsedElSections.has(id);
      inner.style.display = nowCol ? "none" : "block";
      head.querySelector(".chev").classList.toggle("col", nowCol);
    });
    sec.append(head, inner);
    return { sec, inner };
  };

  // --- Pluck-Style Deep Subtree CSS & Component Extraction (Capture v2) ---
  const PLUCK_PROPS = [
    "display", "position", "top", "right", "bottom", "left", "z-index",
    "flex-direction", "flex-wrap", "justify-content", "align-items", "align-content",
    "gap", "row-gap", "column-gap", "flex-grow", "flex-shrink", "flex-basis",
    "grid-template-columns", "grid-template-rows", "grid-column", "grid-row",
    "width", "min-width", "max-width", "height", "min-height", "max-height",
    "padding-top", "padding-right", "padding-bottom", "padding-left",
    "margin-top", "margin-right", "margin-bottom", "margin-left",
    "box-sizing", "overflow", "border-radius",
    "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
    "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
    "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
    "background-color", "background-image", "color",
    "font-family", "font-size", "font-weight", "line-height", "letter-spacing",
    "text-align", "text-transform", "text-decoration-line", "white-space",
    "box-shadow", "opacity", "backdrop-filter", "transform",
    "fill", "stroke", "stroke-width", "object-fit", "aspect-ratio", "cursor",
  ];
  const BLOCK_TAGS = new Set([
    "ADDRESS", "ARTICLE", "ASIDE", "BLOCKQUOTE", "DD", "DIV", "DL", "DT", "FIELDSET",
    "FIGCAPTION", "FIGURE", "FOOTER", "FORM", "H1", "H2", "H3", "H4", "H5", "H6",
    "HEADER", "HR", "LI", "MAIN", "NAV", "OL", "P", "PRE", "SECTION", "TABLE", "UL",
  ]);
  const DEFAULT_STYLE_CACHE = new Map();
  let defaultProbeFrame = null;

  const getFallbackDefaults = (tag) => ({
    display: BLOCK_TAGS.has(tag) ? "block" : tag === "BUTTON" ? "inline-block" : "inline",
    position: "static", top: "auto", right: "auto", bottom: "auto", left: "auto", "z-index": "auto",
    "flex-direction": "row", "flex-wrap": "nowrap", "justify-content": "normal", "align-items": "normal", "align-content": "normal",
    gap: "normal", "row-gap": "normal", "column-gap": "normal", "flex-grow": "0", "flex-shrink": "1", "flex-basis": "auto",
    "grid-template-columns": "none", "grid-template-rows": "none", "grid-column": "auto", "grid-row": "auto",
    width: "auto", "min-width": "0px", "max-width": "none", height: "auto", "min-height": "0px", "max-height": "none",
    "padding-top": "0px", "padding-right": "0px", "padding-bottom": "0px", "padding-left": "0px",
    "margin-top": "0px", "margin-right": "0px", "margin-bottom": "0px", "margin-left": "0px",
    "box-sizing": "content-box", overflow: "visible", "border-radius": "0px",
    "border-top-width": "0px", "border-right-width": "0px", "border-bottom-width": "0px", "border-left-width": "0px",
    "border-top-style": "none", "border-right-style": "none", "border-bottom-style": "none", "border-left-style": "none",
    "background-color": "rgba(0, 0, 0, 0)", "background-image": "none",
    "text-align": "start", "text-transform": "none", "text-decoration-line": "none", "white-space": "normal",
    "letter-spacing": "normal", "box-shadow": "none", opacity: "1", "backdrop-filter": "none", transform: "none",
    fill: "rgb(0, 0, 0)", stroke: "none", "stroke-width": "1px", "object-fit": "fill", "aspect-ratio": "auto", cursor: "auto",
  });

  const getTagDefaultStyles = (tagName) => {
    const tag = String(tagName || "DIV").toUpperCase();
    if (DEFAULT_STYLE_CACHE.has(tag)) return DEFAULT_STYLE_CACHE.get(tag);
    const defs = { ...getFallbackDefaults(tag) };
    try {
      if (!defaultProbeFrame || !document.contains(defaultProbeFrame)) {
        defaultProbeFrame = document.createElement("iframe");
        defaultProbeFrame.id = "__dcd-default-probe";
        defaultProbeFrame.setAttribute("data-dcd-overlay", "true");
        defaultProbeFrame.setAttribute("aria-hidden", "true");
        defaultProbeFrame.setAttribute("tabindex", "-1");
        defaultProbeFrame.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:0;height:0;border:0;visibility:hidden;pointer-events:none;";
        document.documentElement.appendChild(defaultProbeFrame);
      }
      const doc = defaultProbeFrame.contentDocument;
      const win = defaultProbeFrame.contentWindow;
      if (doc && doc.body && win) {
        const probe = doc.createElement(tag.toLowerCase());
        doc.body.appendChild(probe);
        const pcs = win.getComputedStyle(probe);
        PLUCK_PROPS.forEach((p) => {
          const v = pcs.getPropertyValue(p);
          if (v) defs[p] = v;
        });
        probe.remove();
      }
    } catch {
      // Strict frame/CSP fallback uses static defaults cleanly
    }
    DEFAULT_STYLE_CACHE.set(tag, defs);
    return defs;
  };

  const collapseFourSides = (out, prefix, suffix = "") => {
    const t = out[`${prefix}-top${suffix}`];
    const r = out[`${prefix}-right${suffix}`];
    const b = out[`${prefix}-bottom${suffix}`];
    const l = out[`${prefix}-left${suffix}`];
    if ([t, r, b, l].some((v) => v === undefined)) return;
    if (t === r && r === b && b === l) {
      out[`${prefix}${suffix}`] = t;
    } else if (t === b && r === l) {
      out[`${prefix}${suffix}`] = `${t} ${r}`;
    } else {
      out[`${prefix}${suffix}`] = `${t} ${r} ${b} ${l}`;
    }
    delete out[`${prefix}-top${suffix}`];
    delete out[`${prefix}-right${suffix}`];
    delete out[`${prefix}-bottom${suffix}`];
    delete out[`${prefix}-left${suffix}`];
  };

  const extractMeaningfulStyles = (el, parentCs = null) => {
    const cs = getComputedStyle(el);
    const defs = getTagDefaultStyles(el.tagName);
    const disp = cs.getPropertyValue("display");
    const pos = cs.getPropertyValue("position");
    const isFlex = disp.includes("flex");
    const isGrid = disp.includes("grid");
    const isFlexChild = Boolean(parentCs && parentCs.getPropertyValue("display").includes("flex"));
    const isGridChild = Boolean(parentCs && parentCs.getPropertyValue("display").includes("grid"));
    const isSvg = el instanceof SVGElement;
    const isMedia = /^(IMG|VIDEO|CANVAS)$/.test(el.tagName);
    const out = {};

    for (const prop of PLUCK_PROPS) {
      if (!isFlex && /^(flex-direction|flex-wrap|justify-content|align-items|align-content)$/.test(prop)) continue;
      if (!isFlex && !isGrid && /^(gap|row-gap|column-gap)$/.test(prop)) continue;
      if (!isFlexChild && /^(flex-grow|flex-shrink|flex-basis)$/.test(prop)) continue;
      if (!isGrid && /^grid-template-/.test(prop)) continue;
      if (!isGridChild && /^(grid-column|grid-row)$/.test(prop)) continue;
      if (pos === "static" && /^(top|right|bottom|left|z-index)$/.test(prop)) continue;
      if (!isSvg && /^(fill|stroke|stroke-width)$/.test(prop)) continue;
      if (!isMedia && prop === "object-fit") continue;

      const val = cs.getPropertyValue(prop);
      if (!val) continue;
      if (prop === "background-color" && (val === "rgba(0, 0, 0, 0)" || val === "transparent")) continue;
      if (prop === "box-sizing" && val === "content-box") continue;
      if (prop === "overflow" && val === "visible") continue;
      if (prop === "opacity" && val === "1") continue;
      if (prop === "border-radius" && val === "0px") continue;
      if (/^(background-image|box-shadow|transform|backdrop-filter|text-decoration-line|text-transform)$/.test(prop) && val === "none") continue;
      if (prop === "width" || prop === "height") {
        // Only emit explicit dimensions on leaf media/controls or when constrained
        if (!isMedia && !/^(INPUT|TEXTAREA|SELECT|BUTTON|SVG)$/.test(el.tagName) && !el.style[toCamel(prop)]) continue;
      }
      if (/^border-(top|right|bottom|left)-(style|color)$/.test(prop)) {
        const side = prop.split("-")[1];
        if (cs.getPropertyValue(`border-${side}-width`) === "0px" || cs.getPropertyValue(`border-${side}-style`) === "none") continue;
      }
      if (/^border-(top|right|bottom|left)-width$/.test(prop) && val === "0px") continue;
      if (parentCs && /^(color|font-family|font-size|font-weight|line-height|letter-spacing|text-align|white-space)$/.test(prop)) {
        if (val === parentCs.getPropertyValue(prop) && el.children.length > 0) continue;
      }
      if (defs[prop] !== undefined && val === defs[prop]) {
        // Always keep display:flex/grid or non-inline color/font on root
        if (parentCs || !/^(color|font-family|font-size)$/.test(prop)) continue;
      }
      out[prop] = val;
    }

    collapseFourSides(out, "padding");
    collapseFourSides(out, "margin");
    const bw = out["border-top-width"], bs = out["border-top-style"], bc = out["border-top-color"];
    if (bw && bw === out["border-right-width"] && bw === out["border-bottom-width"] && bw === out["border-left-width"] &&
        bs && bs === out["border-right-style"] && bs === out["border-bottom-style"] && bs === out["border-left-style"] &&
        bc && bc === out["border-right-color"] && bc === out["border-bottom-color"] && bc === out["border-left-color"]) {
      out.border = `${bw} ${bs} ${bc}`;
      ["top", "right", "bottom", "left"].forEach((s) => {
        delete out[`border-${s}-width`];
        delete out[`border-${s}-style`];
        delete out[`border-${s}-color`];
      });
    }
    return out;
  };

  const VOID_HTML_TAGS = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  const KEEP_CAPTURE_ATTRS = new Set(["id", "type", "name", "placeholder", "href", "src", "alt", "role", "title", "disabled", "checked", "value"]);

  const sanitizeInlineSvg = (svgEl) => {
    const clone = svgEl.cloneNode(true);
    clone.removeAttribute("data-dcd");
    clone.querySelectorAll("[data-dcd]").forEach((n) => n.removeAttribute("data-dcd"));
    return clone.outerHTML;
  };

  const pluckSubtree = (rootEl, opts = { maxNodes: 80 }) => {
    const cssRules = [];
    const jsxHints = [];
    const palette = new Set();
    const fonts = new Set();
    let nodeCount = 0;
    let classIdx = 0;
    let truncated = false;

    const walk = (el, parentCs, depth) => {
      if (isDockOwnedNode(el)) return { html: "", jsx: "" };
      if (nodeCount >= opts.maxNodes) {
        truncated = true;
        return { html: "", jsx: "" };
      }
      nodeCount++;

      const tag = el.tagName.toLowerCase();
      if (tag === "svg") {
        const svgMarkup = sanitizeInlineSvg(el);
        return { html: svgMarkup, jsx: svgMarkup.replace(/\bclass=/g, "className=").replace(/\bstroke-width=/g, "strokeWidth=").replace(/\bstroke-linecap=/g, "strokeLinecap=").replace(/\bstroke-linejoin=/g, "strokeLinejoin=").replace(/\bfill-rule=/g, "fillRule=").replace(/\bclip-rule=/g, "clipRule=") };
      }

      const cs = getComputedStyle(el);
      const styles = extractMeaningfulStyles(el, parentCs);
      if (styles.color) palette.add(styles.color);
      if (styles["background-color"]) palette.add(styles["background-color"]);
      if (styles["font-family"]) fonts.add(styles["font-family"].split(",")[0].trim().replace(/^["']|["']$/g, ""));

      let hookClass = "";
      const entries = Object.entries(styles);
      if (entries.length) {
        hookClass = `dcd-c${classIdx++}`;
        cssRules.push(`.${hookClass} {\n${entries.map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}`);
      }

      const origClasses = (typeof el.className === "string" ? el.className : "").trim().split(/\s+/).filter((c) => c && !c.startsWith("dcd-"));
      const attrParts = [];
      const jsxAttrParts = [];
      const mergedClasses = [...origClasses, ...(hookClass ? [hookClass] : [])].join(" ");
      if (mergedClasses) attrParts.push(`class="${escHtml(mergedClasses)}"`);

      const camelMap = {};
      entries.forEach(([k, v]) => { camelMap[toCamel(k)] = v; });
      const twCls = entries.length ? mapCssToTailwind(camelMap) : origClasses.join(" ");
      if (twCls) {
        jsxAttrParts.push(`className="${escHtml(twCls)}"`);
        if (hookClass) jsxHints.push({ selector: hookClass, tailwind: twCls });
      }

      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        if (name === "class" || name === "style" || name === "data-dcd" || name === "contenteditable") continue;
        if (!KEEP_CAPTURE_ATTRS.has(name) && !name.startsWith("aria-")) continue;
        let val = attr.value;
        if (name === "src" && /^data:/i.test(val) && val.length > 80) val = "data:[omitted-base64]";
        const safe = `${name}="${escHtml(val)}"`;
        attrParts.push(safe);
        jsxAttrParts.push(safe);
      }

      const indent = "  ".repeat(depth);
      const htmlOpen = `<${tag}${attrParts.length ? " " + attrParts.join(" ") : ""}>`;
      const jsxOpen = `<${tag}${jsxAttrParts.length ? " " + jsxAttrParts.join(" ") : ""}${VOID_HTML_TAGS.has(tag) ? " />" : ">"}`;

      if (VOID_HTML_TAGS.has(tag)) {
        return { html: htmlOpen, jsx: jsxOpen };
      }

      const htmlKids = [];
      const jsxKids = [];
      for (const child of Array.from(el.childNodes)) {
        if (child.nodeType === 3) {
          const txt = child.nodeValue.replace(/\s+/g, " ");
          if (txt.trim()) {
            const safeTxt = escHtml(txt.trim());
            htmlKids.push(safeTxt);
            jsxKids.push(safeTxt);
          }
        } else if (child.nodeType === 1) {
          const res = walk(child, cs, depth + 1);
          if (res.html) htmlKids.push(res.html);
          if (res.jsx) jsxKids.push(res.jsx);
        }
      }

      const onlyText = htmlKids.length <= 1 && !String(htmlKids[0] || "").startsWith("<");
      if (!htmlKids.length) {
        return { html: `${htmlOpen}</${tag}>`, jsx: `${jsxOpen}</${tag}>` };
      }
      if (onlyText) {
        return { html: `${htmlOpen}${htmlKids[0]}</${tag}>`, jsx: `${jsxOpen}${jsxKids[0]}</${tag}>` };
      }
      return {
        html: `${htmlOpen}\n${htmlKids.map((k) => `${indent}  ${k}`).join("\n")}\n${indent}</${tag}>`,
        jsx: `${jsxOpen}\n${jsxKids.map((k) => `${indent}  ${k}`).join("\n")}\n${indent}</${tag}>`,
      };
    };

    const built = walk(rootEl, null, 0);
    return {
      html: built.html,
      jsx: built.jsx,
      css: cssRules.join("\n\n"),
      nodeCount,
      truncated,
      palette: Array.from(palette).slice(0, 12),
      fonts: Array.from(fonts).slice(0, 6),
      jsxHints,
    };
  };

  const captureElementSnippet = (el, format = state.captureFormat) => {
    const plucked = pluckSubtree(el);
    const sel = getUniqueSelector(el);
    const rect = el.getBoundingClientRect();
    const dims = `${Math.round(rect.width)}×${Math.round(rect.height)}`;
    const truncNote = plucked.truncated ? `\n<!-- Truncated at ${plucked.nodeCount} nodes -->` : "";

    if (format === "react-tailwind") {
      return [
        `// Component Capture (${sel} · ${dims})`,
        `// Palette: ${plucked.palette.join(", ") || "inherited"}`,
        "```jsx",
        `${plucked.jsx}${truncNote}`,
        "```",
        ...(plucked.css ? ["", "/* Pruned Reference CSS (for non-utility / exact rules) */", "```css", plucked.css, "```"] : []),
      ].join("\n");
    }

    if (format === "ai-prompt") {
      return [
        `# Rebuild Component: \`${sel}\``,
        `- **Source:** ${location.href}`,
        `- **Dimensions:** ${dims} (${plucked.nodeCount} nodes${plucked.truncated ? ", truncated" : ""})`,
        `- **Colors:** ${plucked.palette.map((c) => `\`${c}\``).join(", ") || "inherited"}`,
        `- **Fonts:** ${plucked.fonts.map((f) => `\`${f}\``).join(", ") || "inherited"}`,
        "",
        "## HTML Structure",
        "```html",
        `${plucked.html}${truncNote}`,
        "```",
        "",
        "## Pruned Computed CSS",
        "```css",
        plucked.css || "/* Inherits browser/parent defaults */",
        "```",
      ].join("\n");
    }

    return [
      `# Web Capture Component (${sel} · ${dims})`,
      "",
      "## HTML",
      "```html",
      `${plucked.html}${truncNote}`,
      "```",
      "",
      "## Pruned CSS",
      "```css",
      plucked.css || "/* Inherits browser/parent defaults */",
      "```",
    ].join("\n");
  };

  const captureGroupSnippet = (els, format = state.captureFormat) => {
    const valid = els.filter((n) => n && document.contains(n));
    if (valid.length <= 1) return captureElementSnippet(valid[0] || state.selectedEl, format);
    if (format === "ai-prompt") {
      return [
        `# Group Component Capture (${valid.length} elements)`,
        `Source: ${location.href}`,
        "",
        ...valid.map((item, i) => `---\n## Item ${i + 1}\n${captureElementSnippet(item, "ai-prompt")}`),
      ].join("\n\n");
    }
    return valid
      .map((item, i) => `/* === Group Item ${i + 1}/${valid.length} === */\n${captureElementSnippet(item, format)}`)
      .join("\n\n");
  };

  // --- Cropped Component Screenshot (Extension captureVisibleTab) ---
  const computeSelectionRect = (els, pad = 6) => {
    const valid = (els || []).filter((n) => n && document.contains(n));
    if (!valid.length) return null;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    valid.forEach((n) => {
      const r = n.getBoundingClientRect();
      if (r.width <= 0 && r.height <= 0) return;
      minX = Math.min(minX, r.left);
      minY = Math.min(minY, r.top);
      maxX = Math.max(maxX, r.right);
      maxY = Math.max(maxY, r.bottom);
    });
    if (!Number.isFinite(minX)) return null;
    const left = Math.max(0, Math.floor(minX - pad));
    const top = Math.max(0, Math.floor(minY - pad));
    const right = Math.min(window.innerWidth, Math.ceil(maxX + pad));
    const bottom = Math.min(window.innerHeight, Math.ceil(maxY + pad));
    return { left, top, width: Math.max(1, right - left), height: Math.max(1, bottom - top) };
  };

  const cropDataUrlToBlob = (dataUrl, rect, dpr = window.devicePixelRatio || 1) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const sx = Math.max(0, Math.round(rect.left * dpr));
          const sy = Math.max(0, Math.round(rect.top * dpr));
          const sw = Math.max(1, Math.min(img.width - sx, Math.round(rect.width * dpr)));
          const sh = Math.max(1, Math.min(img.height - sy, Math.round(rect.height * dpr)));
          const canvas = document.createElement("canvas");
          canvas.width = sw;
          canvas.height = sh;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
          canvas.toBlob((blob) => {
            if (blob) resolve({ blob, width: sw, height: sh });
            else reject(new Error("Canvas PNG encoding failed"));
          }, "image/png");
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = () => reject(new Error("Failed to decode captured tab image"));
      img.src = dataUrl;
    });

  const captureComponentScreenshot = async (els, opts = {}) => {
    const targets = (els || []).filter((n) => n && document.contains(n));
    const code = typeof opts.code === "string"
      ? opts.code
      : targets.length > 1
        ? captureGroupSnippet(targets, state.captureFormat)
        : captureElementSnippet(targets[0] || state.selectedEl, state.captureFormat);
    const label = opts.label || "code";
    const rect = computeSelectionRect(targets);
    const hasOverride = typeof window.__DCD_CAPTURE_TAB_OVERRIDE__ === "function";
    const hasExtensionApi = typeof chrome !== "undefined" && Boolean(chrome?.runtime?.id) && typeof chrome?.runtime?.sendMessage === "function";

    if (!rect) {
      setStatus("Element has zero visible area", true);
      return null;
    }
    if (!hasOverride && !hasExtensionApi) {
      try { await navigator.clipboard.writeText(code); } catch {}
      setStatus(`Screenshot requires Chromium Extension — copied ${label}`, "info");
      return { fallbackCodeOnly: true, code, rect };
    }

    const hiddenRestore = [];
    const hideEl = (node) => {
      if (!node) return;
      hiddenRestore.push([node, node.style.visibility]);
      node.style.visibility = "hidden";
    };
    hideEl(host);
    document.querySelectorAll('[data-dcd-overlay="true"]').forEach(hideEl);

    let dataUrl = "";
    try {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      if (hasOverride) {
        dataUrl = await window.__DCD_CAPTURE_TAB_OVERRIDE__(rect);
      } else {
        const resp = await chrome.runtime.sendMessage({ type: "DCD_CAPTURE_VISIBLE_TAB" });
        if (!resp?.ok || !resp.dataUrl) throw new Error(resp?.error || "captureVisibleTab failed");
        dataUrl = resp.dataUrl;
      }
    } finally {
      hiddenRestore.forEach(([node, prev]) => {
        if (prev) node.style.visibility = prev;
        else node.style.removeProperty("visibility");
      });
    }

    const dpr = window.devicePixelRatio || 1;
    const { blob, width, height } = await cropDataUrlToBlob(dataUrl, rect, dpr);
    let copiedBoth = false;
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([
          new ClipboardItem({
            "image/png": blob,
            "text/plain": new Blob([code], { type: "text/plain" }),
          }),
        ]);
        copiedBoth = true;
      } catch {}
    }
    if (!copiedBoth) {
      try { await navigator.clipboard.writeText(code); } catch {}
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dcd-component-${width}x${height}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Downloaded PNG (${width}×${height}) + copied ${label}`);
      return { blob, width, height, code, downloaded: true };
    }
    setStatus(`Copied ${label} + PNG (${width}×${height})`);
    return { blob, width, height, code, downloaded: false };
  };

  // --- Encrypted Client-Side Site Mod Vault (AES-256-GCM + PBKDF2-SHA256, Local-Only) ---
  const VAULT_KEY = `__dcd_mod_vault_v1:${location.origin}`;
  const VAULT_DB = "__dcd_vault_db";
  const VAULT_STORE = "keys";
  const te = new TextEncoder();
  const td = new TextDecoder();

  const b64Enc = (u8) => {
    let bin = "";
    const arr = u8 instanceof Uint8Array ? u8 : new Uint8Array(u8);
    for (let i = 0; i < arr.length; i++) bin += String.fromCharCode(arr[i]);
    return btoa(bin);
  };
  const b64Dec = (b64) => {
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  };

  const LocalEncryptedVault = {
    isSupported() {
      return Boolean(window.crypto?.subtle && window.isSecureContext);
    },
    _hasChromeStorage() {
      return typeof chrome !== "undefined" && Boolean(chrome?.storage?.local);
    },
    async _readRaw() {
      if (this._hasChromeStorage()) {
        const res = await chrome.storage.local.get(VAULT_KEY);
        return res?.[VAULT_KEY] || null;
      }
      const raw = localStorage.getItem(VAULT_KEY);
      return raw ? JSON.parse(raw) : null;
    },
    async _writeRaw(obj) {
      if (this._hasChromeStorage()) {
        await chrome.storage.local.set({ [VAULT_KEY]: obj });
      } else {
        localStorage.setItem(VAULT_KEY, JSON.stringify(obj));
      }
    },
    async _removeRaw() {
      if (this._hasChromeStorage()) {
        await chrome.storage.local.remove(VAULT_KEY);
      } else {
        localStorage.removeItem(VAULT_KEY);
      }
    },
    _openDb() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(VAULT_DB, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(VAULT_STORE)) db.createObjectStore(VAULT_STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error("IndexedDB unavailable"));
      });
    },
    async _getOrCreateDeviceKey() {
      const db = await this._openDb();
      try {
        const existing = await new Promise((resolve, reject) => {
          const tx = db.transaction(VAULT_STORE, "readonly");
          const getReq = tx.objectStore(VAULT_STORE).get(location.origin);
          getReq.onsuccess = () => resolve(getReq.result || null);
          getReq.onerror = () => reject(getReq.error);
        });
        if (existing) return existing;
        const key = await crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
        await new Promise((resolve, reject) => {
          const tx = db.transaction(VAULT_STORE, "readwrite");
          const putReq = tx.objectStore(VAULT_STORE).put(key, location.origin);
          putReq.onsuccess = () => resolve();
          putReq.onerror = () => reject(putReq.error);
        });
        return key;
      } finally {
        db.close();
      }
    },
    async _deleteDeviceKey() {
      try {
        const db = await this._openDb();
        await new Promise((resolve) => {
          const tx = db.transaction(VAULT_STORE, "readwrite");
          tx.objectStore(VAULT_STORE).delete(location.origin);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
        db.close();
      } catch {}
    },
    async _derivePassphraseKey(passphrase, salt) {
      const baseKey = await crypto.subtle.importKey("raw", te.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
      return crypto.subtle.deriveKey(
        { name: "PBKDF2", salt, iterations: 250000, hash: "SHA-256" },
        baseKey,
        { name: "AES-GCM", length: 256 },
        false,
        ["encrypt", "decrypt"]
      );
    },
    async encryptWithPassphrase(payload, passphrase) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await this._derivePassphraseKey(passphrase, salt);
      const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(JSON.stringify(payload)));
      return {
        v: 1, mode: "passphrase", alg: "AES-256-GCM", kdf: "PBKDF2-SHA256", iter: 250000,
        enabled: true, updatedAt: payload.updatedAt || new Date().toISOString(),
        salt: b64Enc(salt), iv: b64Enc(iv), ct: b64Enc(ct),
      };
    },
    async decryptWithPassphrase(envelope, passphrase) {
      const salt = b64Dec(envelope.salt);
      const iv = b64Dec(envelope.iv);
      const key = await this._derivePassphraseKey(passphrase, salt);
      const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, b64Dec(envelope.ct));
      return JSON.parse(td.decode(pt));
    },
    async save(payload, passphrase = null) {
      if (!this.isSupported()) throw new Error("Web Crypto secure context required");
      let envelope;
      if (passphrase) {
        envelope = await this.encryptWithPassphrase(payload, passphrase);
      } else {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await this._getOrCreateDeviceKey();
        const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, te.encode(JSON.stringify(payload)));
        envelope = {
          v: 1, mode: "device", alg: "AES-256-GCM", enabled: true,
          updatedAt: payload.updatedAt, iv: b64Enc(iv), ct: b64Enc(ct),
        };
      }
      await this._writeRaw(envelope);
      state.modVault = { status: "active", mode: envelope.mode, updatedAt: envelope.updatedAt, payload, error: "" };
      return envelope;
    },
    async loadOnBoot() {
      if (!this.isSupported()) return { status: "unsupported" };
      const env = await this._readRaw();
      if (!env || !env.ct || !env.iv) return { status: "none" };
      if (env.mode === "passphrase") {
        state.modVault = { status: "locked", mode: "passphrase", updatedAt: env.updatedAt || null, payload: null, error: "" };
        return state.modVault;
      }
      if (env.enabled === false) {
        try {
          const key = await this._getOrCreateDeviceKey();
          const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64Dec(env.iv) }, key, b64Dec(env.ct));
          const payload = JSON.parse(td.decode(pt));
          state.modVault = { status: "paused", mode: "device", updatedAt: env.updatedAt || null, payload, error: "" };
        } catch {
          state.modVault = { status: "paused", mode: "device", updatedAt: env.updatedAt || null, payload: null, error: "" };
        }
        return state.modVault;
      }
      try {
        const key = await this._getOrCreateDeviceKey();
        const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64Dec(env.iv) }, key, b64Dec(env.ct));
        const payload = JSON.parse(td.decode(pt));
        state.modVault = { status: "active", mode: "device", updatedAt: env.updatedAt || null, payload, error: "" };
        return state.modVault;
      } catch {
        state.modVault = { status: "none", mode: "device", updatedAt: null, payload: null, error: "" };
        return state.modVault;
      }
    },
    async unlock(passphrase) {
      const env = await this._readRaw();
      if (!env || env.mode !== "passphrase") throw new Error("No passphrase-locked mod found");
      const payload = await this.decryptWithPassphrase(env, passphrase);
      state.modVault = { status: "active", mode: "passphrase", updatedAt: env.updatedAt || null, payload, error: "" };
      return payload;
    },
    async setEnabled(enabled) {
      const env = await this._readRaw();
      if (!env) return;
      env.enabled = Boolean(enabled);
      await this._writeRaw(env);
    },
    async clear() {
      await this._removeRaw();
      await this._deleteDeviceKey();
    },
  };

  const collectCurrentModPayload = () => {
    const tokens = [];
    for (const k of Object.keys(state.tokens)) {
      if (!isTokenModified(k)) continue;
      const m = state.tokens[k];
      tokens.push({
        key: k,
        kind: m.kind || "css-var",
        cssProp: m.cssProp,
        value: m.value,
        unit: m.unit || "",
        valueFormat: m.valueFormat || "",
        scopeSelector: m.scopeSelector || ":root",
        sampleSelectors: m.sampleSelectors || [],
      });
    }
    const overrides = Array.from(state.elementOverrides.entries()).map(([sel, slot]) => [sel, cloneSlot(slot)]);
    const notes = state.comments.map((c) => ({ selector: c.selector, text: c.text }));
    return {
      version: 1,
      origin: location.origin,
      updatedAt: new Date().toISOString(),
      tokens,
      overrides,
      notes,
    };
  };

  const applyModOverridesOnly = (payload) => {
    if (!payload || !Array.isArray(payload.overrides)) return;
    for (const [sel, slot] of payload.overrides) {
      if (!slot) continue;
      let targets = [];
      try { targets = Array.from(document.querySelectorAll(sel)); } catch {}
      targets.forEach((el) => {
        if (isDockOwnedNode(el)) return;
        ensureSnapshot(el);
        if (slot.styles) {
          detachConflictingComputedTokens(el, slot.styles);
          for (const [p, v] of Object.entries(slot.styles)) el.style[p] = v;
        }
        if (slot.attrs) {
          for (const [a, v] of Object.entries(slot.attrs)) {
            if (v === null) el.removeAttribute(a);
            else el.setAttribute(a, v);
          }
        }
        if (slot.text !== undefined) {
          if (el.children.length > 0) {
            const dNodes = getDirectNonEmptyTextNodes(el);
            if (dNodes[0]) dNodes[0].nodeValue = slot.text;
          } else {
            el.textContent = slot.text;
          }
        }
      });
      state.elementOverrides.set(sel, cloneSlot(slot));
    }
  };

  const applyModPayload = (payload) => {
    if (!payload) return;
    if (Array.isArray(payload.tokens)) {
      payload.tokens.forEach((saved) => {
        const meta = state.tokens[saved.key];
        if (!meta) return;
        meta.value = saved.value;
        if (saved.unit !== undefined) meta.unit = saved.unit;
        if (saved.valueFormat) meta.valueFormat = saved.valueFormat;
        applyToken(saved.key, meta);
      });
    }
    applyModOverridesOnly(payload);
    if (Array.isArray(payload.notes) && payload.notes.length && state.comments.length === 0) {
      payload.notes.forEach((n) => {
        let el = null;
        try { el = document.querySelector(n.selector); } catch {}
        if (!el || isDockOwnedNode(el)) return;
        const id = state.nextCommentId++;
        const rect = el.getBoundingClientRect();
        const pin = document.createElement("div");
        pin.setAttribute("data-dcd-overlay", "true");
        pin.textContent = String(id);
        Object.assign(pin.style, {
          position: "fixed", width: "20px", height: "20px", borderRadius: "50%",
          background: "#f59e0b", color: "#0c0d10", fontWeight: "700", fontSize: "11px",
          border: "1.5px solid #0c0d10", fontVariantNumeric: "tabular-nums",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: "2147483646", boxShadow: "0 0 0 1px rgba(251,191,36,0.48), 0 3px 10px rgba(0,0,0,0.55)", pointerEvents: "none",
        });
        document.documentElement.appendChild(pin);
        state.comments.push({
          id, selector: n.selector, text: n.text || "", el, pinEl: pin,
          tag: el.tagName.toLowerCase(), width: Math.round(rect.width), height: Math.round(rect.height),
        });
      });
    }
    updateOverlays();
  };

  const clearSessionTweaksToPristine = (opts = {}) => {
    if (state.activeInlineEdit) {
      state.activeInlineEdit.cancel();
      state.activeInlineEdit = null;
    }
    state.gestureSeq++;
    state.internalMutationDepth++;
    try {
      document.querySelectorAll("[data-dcd]").forEach((el) => el.removeAttribute("data-dcd"));
      const liveSheet = document.getElementById("__dcd-live-style");
      if (liveSheet) liveSheet.textContent = "";
      const scopedSheet = document.getElementById("__dcd-scoped-vars");
      if (scopedSheet) scopedSheet.textContent = "";
      if (defaultProbeFrame) { defaultProbeFrame.remove(); defaultProbeFrame = null; }
      state.activeComputed.clear();

      for (const [el, snap] of state.elementSnapshots.entries()) {
        if (!document.contains(el)) continue;
        if (snap.hadStyleAttr) el.setAttribute("style", snap.styleAttr);
        else el.removeAttribute("style");
        if (snap.hasCEAttr) el.setAttribute("contenteditable", snap.prevCE);
        else el.removeAttribute("contenteditable");
        if (snap.hasChildren) snap.directTexts.forEach(([node, origVal]) => { node.nodeValue = origVal; });
        else if (snap.textContent !== null) el.textContent = snap.textContent;
        for (const [attr, origVal] of Object.entries(snap.attrs)) {
          if (origVal === null) el.removeAttribute(attr);
          else el.setAttribute(attr, origVal);
        }
      }
    } finally {
      state.internalMutationDepth--;
    }
    state.elementSnapshots.clear();
    state.elementOverrides.clear();
    state.undoStack = [];
    state.selectedEl = null;
    state.selectedEls = [];
    state.hoveredEl = null;
    state.altPressed = false;
    if (!opts.skipMesurerReset && window.__DCD_MESURER__?.isOpen?.()) {
      window.__DCD_MESURER__.clearWorkspace?.();
    }

    state.tokens = JSON.parse(JSON.stringify(state.initialTokens));
    if (state.fromServer) {
      for (const [k, meta] of Object.entries(state.tokens)) applyToken(k, meta);
    } else {
      for (const [k, meta] of Object.entries(state.tokens)) {
        if (meta.kind === "css-var") clearTokenOverride(k, meta);
      }
    }

    state.comments.forEach((c) => c.pinEl.remove());
    state.comments = [];
    state.nextCommentId = 1;
    setMode("idle");
    updateOverlays();
  };

  // --- Render Tabs ---
  const render = () => {
    notesTab.innerHTML = state.comments.length > 0
      ? `Notes <span class="tab-badge">${state.comments.length}</span>`
      : "Notes";
    const mvStatus = state.modVault.status;
    modsTab.innerHTML = mvStatus === "active"
      ? `Mods <span class="tab-badge on">On</span>`
      : mvStatus === "locked"
        ? `Mods <span class="tab-badge">Lock</span>`
        : "Mods";
    bodyEl.innerHTML = "";

    if (state.tab === "tokens") {
      const topBar = document.createElement("div");
      topBar.style.cssText = "display:flex;gap:6px;align-items:center;flex-shrink:0;";
      const sWrap = document.createElement("div");
      sWrap.className = "search-wrap";
      sWrap.innerHTML = `<span class="search-ico">${SVG.search}</span>`;
      const filterInput = document.createElement("input");
      filterInput.type = "text";
      filterInput.id = "tokFilter";
      filterInput.placeholder = `Filter ${Object.keys(state.tokens).length} tokens...`;
      filterInput.value = state.tokenFilter;
      const clearBtn = document.createElement("button");
      clearBtn.className = "search-clear";
      clearBtn.textContent = "×";
      clearBtn.style.display = state.tokenFilter ? "block" : "none";
      sWrap.append(filterInput, clearBtn);

      const rescanBtn = document.createElement("button");
      rescanBtn.className = "tool-pill";
      rescanBtn.id = "rescanBtn";
      rescanBtn.innerHTML = `${SVG.rescan}<span>${state.rescanDirty ? "Refresh" : "Rescan"}</span>`;
      rescanBtn.title = "Rescan active CSS vars and live page palette";
      if (state.rescanDirty) rescanBtn.style.borderColor = "rgba(240, 90, 43, 0.55)";
      topBar.append(sWrap, rescanBtn);
      bodyEl.appendChild(topBar);

      // Category Pills
      const pillsBar = document.createElement("div");
      pillsBar.className = "pills";
      const modCount = Object.keys(state.tokens).filter(isTokenModified).length;
      const presentCats = new Set(Object.values(state.tokens).map((m) => m.category || "other"));
      const pillDefs = [{ id: "all", label: "All" }];
      if (modCount > 0 || state.activePill === "modified") pillDefs.push({ id: "modified", label: `Modified (${modCount})` });
      CATEGORY_ORDER.filter((c) => presentCats.has(c)).forEach((c) => pillDefs.push({ id: c, label: CATEGORY_LABELS[c] || c }));

      pillDefs.forEach((p) => {
        const b = document.createElement("button");
        b.className = `pill ${state.activePill === p.id ? "active" : ""}`;
        b.textContent = p.label;
        b.addEventListener("click", () => { state.activePill = p.id; render(); });
        pillsBar.appendChild(b);
      });
      bodyEl.appendChild(pillsBar);

      const listWrap = document.createElement("div");
      bodyEl.appendChild(listWrap);

      filterInput.addEventListener("input", (e) => {
        state.tokenFilter = e.target.value.toLowerCase();
        clearBtn.style.display = state.tokenFilter ? "block" : "none";
        renderTokenList(listWrap);
      });
      clearBtn.addEventListener("click", () => {
        state.tokenFilter = "";
        filterInput.value = "";
        clearBtn.style.display = "none";
        renderTokenList(listWrap);
      });
      rescanBtn.addEventListener("click", () => {
        const fresh = scanUnifiedTokens();
        for (const [k, meta] of Object.entries(fresh)) {
          if (!isTokenModified(k)) {
            state.tokens[k] = meta;
            state.initialTokens[k] = JSON.parse(JSON.stringify({ ...meta, elementRefs: undefined }));
          }
        }
        state.rescanDirty = false;
        render();
        setStatus(`Scanned ${Object.keys(state.tokens).length} live tokens`);
      });

      renderTokenList(listWrap);
      return;
    }

    if (state.tab === "element") {
      if (!state.selectedEl || !document.contains(state.selectedEl)) {
        bodyEl.innerHTML = `<div class="empty-state">
          <p class="empty-lead">Click <span class="kbd-inline pick">Pick</span> in the header, then select any element on the page to inspect format-aware controls.</p>
          <p class="empty-tip"><span class="empty-tip-lbl">Tip:</span>Hold <span class="kbd-inline">Shift+Click</span> to multi-select a group, or <span class="kbd-inline">Double-click</span> leaf text to edit inline.</p>
        </div>`;
        return;
      }

      const el = state.selectedEl;
      const sel = getUniqueSelector(el);
      const cs = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      const info = classifyElement(el, cs);

      // Leaf-preserving Selector Badge
      const selParts = sel.split(" > ");
      const leafPart = selParts.pop();
      const prefixPart = selParts.length ? selParts.join(" > ") + " > " : "";

      const badge = document.createElement("div");
      badge.className = "sel-badge";
      const selSpan = document.createElement("span");
      selSpan.className = "sel-text";
      selSpan.title = sel;
      if (prefixPart) {
        const pre = document.createElement("span");
        pre.style.cssText = "overflow:hidden;text-overflow:ellipsis;flex:1 1 0;min-width:14px;";
        pre.textContent = prefixPart;
        selSpan.appendChild(pre);
      }
      const leafEl = document.createElement("span");
      leafEl.className = "sel-leaf";
      leafEl.textContent = leafPart;
      const dimsEl = document.createElement("span");
      dimsEl.className = "sel-dims";
      dimsEl.textContent = `${Math.round(rect.width)}×${Math.round(rect.height)}`;
      selSpan.append(leafEl, dimsEl);

      const upBtn = document.createElement("button");
      upBtn.className = "ghost-icon-btn";
      upBtn.innerHTML = SVG.parent;
      upBtn.title = "Select parent element";
      upBtn.disabled = !el.parentElement || el.parentElement === document.documentElement;
      upBtn.addEventListener("click", () => {
        if (el.parentElement && el.parentElement !== document.documentElement) {
          state.selectedEl = el.parentElement;
          state.selectedEls = [el.parentElement];
          state.gestureSeq++;
          updateOverlays();
          render();
        }
      });

      const sibsBtn = document.createElement("button");
      sibsBtn.className = "mini-btn";
      sibsBtn.id = "sibsBtn";
      sibsBtn.textContent = "+Sibs";
      sibsBtn.title = "Select matching sibling elements";
      const matchingSibs = el.parentElement
        ? Array.from(el.parentElement.children).filter((c) => {
            if (c.tagName !== el.tagName || isDockOwnedNode(c)) return false;
            const r = c.getBoundingClientRect();
            return r.width > 0 || r.height > 0;
          }).slice(0, 12)
        : [el];
      sibsBtn.disabled = matchingSibs.length <= 1;
      sibsBtn.addEventListener("click", () => {
        state.selectedEls = [el, ...matchingSibs.filter((s) => s !== el)];
        state.gestureSeq++;
        updateOverlays();
        render();
        setStatus(`Selected ${state.selectedEls.length} sibling <${el.tagName.toLowerCase()}> elements`, "info");
      });

      const capBtn = document.createElement("button");
      capBtn.className = "btn btn-sm";
      capBtn.id = "captureBtn";
      capBtn.style.flex = "0 0 auto";
      capBtn.textContent = state.selectedEls.length > 1 ? `Capture (${state.selectedEls.length})` : "Capture";
      capBtn.addEventListener("click", async () => {
        try {
          const targets = state.selectedEls.length > 1 ? state.selectedEls : [el];
          const text = targets.length > 1
            ? captureGroupSnippet(targets, state.captureFormat)
            : captureElementSnippet(el, state.captureFormat);
          await navigator.clipboard.writeText(text);
          const lbl = state.captureFormat === "react-tailwind" ? "React+TW" : state.captureFormat === "ai-prompt" ? "AI Prompt" : "HTML+CSS";
          setStatus(targets.length > 1 ? `Captured ${targets.length} elements (${lbl})` : `Captured ${lbl}`);
        } catch {
          setStatus("Clipboard blocked by browser", true);
        }
      });
      badge.append(selSpan, upBtn, sibsBtn, capBtn);
      bodyEl.appendChild(badge);

      if (state.selectedEls.length > 1) {
        const gBar = document.createElement("div");
        gBar.className = "group-bar";
        const gHead = document.createElement("div");
        gHead.className = "group-head";
        gHead.innerHTML = `<span>Group · ${state.selectedEls.length} selected</span>`;
        const gClear = document.createElement("button");
        gClear.type = "button";
        gClear.className = "mini-btn";
        gClear.textContent = "Single";
        gClear.title = "Keep only primary element";
        gClear.addEventListener("click", () => {
          state.selectedEls = [el];
          updateOverlays();
          render();
        });
        gHead.appendChild(gClear);
        const gChips = document.createElement("div");
        gChips.className = "group-chips";
        state.selectedEls.forEach((node) => {
          const chip = document.createElement("span");
          chip.className = "group-chip";
          const tagTxt = node.tagName.toLowerCase() + (node.id ? `#${node.id}` : typeof node.className === "string" && node.className.trim() ? `.${node.className.trim().split(/\s+/)[0]}` : "");
          const lbl = document.createElement("span");
          lbl.textContent = tagTxt;
          lbl.title = getUniqueSelector(node);
          const rm = document.createElement("button");
          rm.type = "button";
          rm.textContent = "×";
          rm.title = "Remove from group";
          rm.addEventListener("click", () => {
            state.selectedEls = state.selectedEls.filter((x) => x !== node);
            if (!state.selectedEls.length) state.selectedEl = null;
            else if (state.selectedEl === node) state.selectedEl = state.selectedEls[0];
            updateOverlays();
            render();
          });
          chip.append(lbl, rm);
          gChips.appendChild(chip);
        });
        gBar.append(gHead, gChips);
        bodyEl.appendChild(gBar);
      }

      // Apply to similar checkbox
      const simWrap = document.createElement("label");
      simWrap.className = "sim-row";
      const simCb = document.createElement("input");
      simCb.type = "checkbox";
      simCb.id = "simCheck";
      const simLabel = document.createElement("span");
      simLabel.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
      simLabel.innerHTML = `Apply to all <code>${escHtml(getBroadSelector(el))}</code>`;
      simWrap.append(simCb, simLabel);
      bodyEl.appendChild(simWrap);
      const isSim = () => simCb.checked;

      // 1. SVG Vector Section
      if (info.isSvg) {
        const { sec, inner } = makeElSection("svg", "Vector (SVG)");
        ["fill", "stroke"].forEach((prop) => {
          const cInfo = parseColorInfo(cs[prop]);
          const row = document.createElement("div");
          row.className = "row-inline";
          row.innerHTML = `<span class="label">${prop === "fill" ? "Fill" : "Stroke"}</span>`;
          const cap = document.createElement("div");
          cap.className = "color-pill";
          const sw = document.createElement("div");
          sw.className = "swatch";
          const fill = document.createElement("div");
          fill.className = "swatch-fill";
          fill.style.background = cInfo.transparent ? "transparent" : cInfo.norm;
          const pk = document.createElement("input");
          pk.type = "color";
          pk.value = cInfo.hex;
          sw.append(fill, pk);
          const tx = document.createElement("input");
          tx.type = "text";
          tx.className = "color-hex";
          tx.value = cInfo.transparent ? "none" : cInfo.hex;
          const noneBtn = document.createElement("button");
          noneBtn.className = `ghost-icon-btn ${cInfo.transparent ? "active" : ""}`;
          noneBtn.innerHTML = SVG.transp;
          noneBtn.title = "None";

          noneBtn.addEventListener("click", () => {
            const next = noneBtn.classList.toggle("active") ? "none" : pk.value;
            tx.value = next;
            fill.style.background = next === "none" ? "transparent" : next;
            mutateElementStyles(el, { [prop]: next }, isSim());
          });
          pk.addEventListener("input", (e) => {
            noneBtn.classList.remove("active");
            tx.value = e.target.value;
            fill.style.background = e.target.value;
            mutateElementStyles(el, { [prop]: e.target.value }, isSim());
          });
          tx.addEventListener("change", (e) => {
            const v = e.target.value.trim();
            const parsed = parseColorInfo(v);
            noneBtn.classList.toggle("active", parsed.transparent || v === "none");
            if (!parsed.transparent) pk.value = parsed.hex;
            fill.style.background = parsed.transparent ? "transparent" : parsed.norm;
            mutateElementStyles(el, { [prop]: v }, isSim());
          });
          cap.append(sw, tx, noneBtn);
          row.appendChild(cap);
          inner.appendChild(row);
        });
        const svgGrid = document.createElement("div");
        svgGrid.className = "row-2col";
        svgGrid.appendChild(makeScrubCell({
          label: "Stroke W", val: Math.round(parseFloat(cs.strokeWidth) || 0), min: 0, max: 12, step: 0.5, unit: "px",
          onInput: (v) => mutateElementStyles(el, { strokeWidth: `${v}px` }, isSim()),
        }));
        if (info.isSvgRoot) {
          svgGrid.appendChild(makeScrubCell({
            label: "Size", val: Math.round(rect.width), min: 12, max: 512, unit: "px",
            onInput: (v) => mutateElementStyles(el, { width: `${v}px`, height: `${v}px` }, isSim()),
          }));
        }
        inner.appendChild(svgGrid);
        bodyEl.appendChild(sec);
      }

      // 2. Media Section
      if (info.isMediaEl && info.mediaTarget) {
        const mEl = info.mediaTarget;
        const mcs = getComputedStyle(mEl);
        const { sec, inner } = makeElSection("media", "Media");
        const fitSeg = document.createElement("div");
        fitSeg.className = "seg";
        ["cover", "contain", "fill"].forEach((f) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${mcs.objectFit === f ? "active" : ""}`;
          b.textContent = f;
          b.addEventListener("click", () => {
            fitSeg.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(mEl, { objectFit: f }, false);
          });
          fitSeg.appendChild(b);
        });
        const arSeg = document.createElement("div");
        arSeg.className = "seg";
        ["auto", "1 / 1", "16 / 9", "4 / 3"].forEach((ar) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${mcs.aspectRatio === ar ? "active" : ""}`;
          b.textContent = ar.replace(/\s+/g, "");
          b.addEventListener("click", () => {
            arSeg.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(mEl, { aspectRatio: ar }, false);
          });
          arSeg.appendChild(b);
        });
        inner.append(fitSeg, arSeg);
        if (mEl.tagName === "IMG") {
          const rawSrc = mEl.getAttribute("src") || "";
          const srcIn = document.createElement("input");
          srcIn.type = "text"; srcIn.style.marginTop = "6px";
          srcIn.placeholder = "Image src";
          srcIn.value = rawSrc.startsWith("data:") ? "[data-uri]" : rawSrc;
          srcIn.addEventListener("change", (e) => {
            if (e.target.value && e.target.value !== "[data-uri]") mutateElementAttr(mEl, "src", e.target.value);
          });
          const altIn = document.createElement("input");
          altIn.type = "text"; altIn.style.marginTop = "5px";
          altIn.placeholder = "Alt text";
          altIn.value = mEl.getAttribute("alt") || "";
          altIn.addEventListener("change", (e) => mutateElementAttr(mEl, "alt", e.target.value));
          inner.append(srcIn, altIn);
        }
        bodyEl.appendChild(sec);
      }

      // 3. Layout Section
      if (info.isContainer) {
        const { sec, inner } = makeElSection("layout", "Layout");
        const dispSeg = document.createElement("div");
        dispSeg.className = "seg";
        const flexControls = document.createElement("div");
        const gridControls = document.createElement("div");
        const gapWrap = document.createElement("div");
        gapWrap.style.marginTop = "6px";

        const syncLayoutSubcontrols = (dispVal) => {
          flexControls.style.display = /flex/.test(dispVal) ? "block" : "none";
          gridControls.style.display = /grid/.test(dispVal) ? "block" : "none";
          gapWrap.style.display = dispVal === "block" ? "none" : "block";
        };
        ["block", "flex", "inline-flex", "grid"].forEach((d) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${info.disp === d ? "active" : ""}`;
          b.textContent = d;
          b.addEventListener("click", () => {
            dispSeg.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { display: d }, isSim());
            syncLayoutSubcontrols(d);
          });
          dispSeg.appendChild(b);
        });
        inner.appendChild(dispSeg);

        const dirRow = document.createElement("div");
        dirRow.className = "seg";
        ["row", "column"].forEach((fd) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${cs.flexDirection === fd ? "active" : ""}`;
          b.textContent = `Dir: ${fd}`;
          b.addEventListener("click", () => {
            dirRow.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { flexDirection: fd }, isSim());
          });
          dirRow.appendChild(b);
        });
        const justWrap = document.createElement("div");
        justWrap.className = "seg-row";
        justWrap.innerHTML = `<span class="seg-axis">Justify</span>`;
        const justRow = document.createElement("div");
        justRow.className = "seg";
        [
          { label: "Start", val: "flex-start", match: /^(flex-)?start|normal$/ },
          { label: "Center", val: "center", match: /^center$/ },
          { label: "Between", val: "space-between", match: /^space-between$/ },
        ].forEach((j) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${j.match.test(cs.justifyContent) ? "active" : ""}`;
          b.textContent = j.label;
          b.addEventListener("click", () => {
            justRow.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { justifyContent: j.val }, isSim());
          });
          justRow.appendChild(b);
        });
        justWrap.appendChild(justRow);
        const alignWrap = document.createElement("div");
        alignWrap.className = "seg-row";
        alignWrap.innerHTML = `<span class="seg-axis">Align</span>`;
        const alignRow = document.createElement("div");
        alignRow.className = "seg";
        [
          { label: "Stretch", val: "stretch", match: /^stretch|normal$/ },
          { label: "Center", val: "center", match: /^center$/ },
          { label: "Top", val: "flex-start", match: /^(flex-)?start$/ },
        ].forEach((a) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${a.match.test(cs.alignItems) ? "active" : ""}`;
          b.textContent = a.label;
          b.addEventListener("click", () => {
            alignRow.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { alignItems: a.val }, isSim());
          });
          alignRow.appendChild(b);
        });
        alignWrap.appendChild(alignRow);
        flexControls.append(dirRow, justWrap, alignWrap);

        const inlineGrid = el.style.gridTemplateColumns || "";
        const repMatch = inlineGrid.match(/repeat\(\s*(\d+)/);
        const colCount = repMatch ? Number(repMatch[1])
          : (cs.gridTemplateColumns && cs.gridTemplateColumns !== "none" && !/subgrid|\[/.test(cs.gridTemplateColumns)
            ? cs.gridTemplateColumns.trim().split(/\s+/).length : 0);
        const gridSeg = document.createElement("div");
        gridSeg.className = "seg";
        [1, 2, 3, 4, 6].forEach((n) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${colCount === n ? "active" : ""}`;
          b.textContent = `${n}c`;
          b.addEventListener("click", () => {
            gridSeg.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }, isSim());
          });
          gridSeg.appendChild(b);
        });
        gridControls.appendChild(gridSeg);

        gapWrap.appendChild(makeScrubCell({
          label: "Gap", val: Math.round(parseFloat(cs.gap) || 0), min: 0, max: 64, unit: "px",
          onInput: (v) => mutateElementStyles(el, { gap: `${v}px` }, isSim()),
        }));
        syncLayoutSubcontrols(info.disp);
        inner.append(flexControls, gridControls, gapWrap);
        bodyEl.appendChild(sec);
      }

      // 4. Colors & Background (Unified single-line color capsules!)
      if (!info.isSvg || info.isSvgRoot) {
        const { sec, inner } = makeElSection("colors", "Colors & Background");
        if (cs.backgroundImage && cs.backgroundImage !== "none") {
          const notice = document.createElement("div");
          notice.className = "notice";
          notice.innerHTML = `<span>Gradient / BG image active</span>`;
          const clrBtn = document.createElement("button");
          clrBtn.className = "mini-btn";
          clrBtn.textContent = "Clear BG";
          clrBtn.addEventListener("click", () => { mutateElementStyles(el, { backgroundImage: "none" }, isSim()); notice.remove(); });
          notice.appendChild(clrBtn);
          inner.appendChild(notice);
        }

        if (info.isTextual) {
          const tCol = parseColorInfo(cs.color);
          const row = document.createElement("div");
          row.className = "row-inline";
          row.innerHTML = `<span class="label">Text Color</span>`;
          const cap = document.createElement("div");
          cap.className = "color-pill";
          const sw = document.createElement("div"); sw.className = "swatch";
          const fill = document.createElement("div"); fill.className = "swatch-fill"; fill.style.background = tCol.norm;
          const pk = document.createElement("input"); pk.type = "color"; pk.value = tCol.hex;
          sw.append(fill, pk);
          const tx = document.createElement("input"); tx.type = "text"; tx.className = "color-hex"; tx.value = tCol.hex;
          pk.addEventListener("input", (e) => { tx.value = e.target.value; fill.style.background = e.target.value; mutateElementStyles(el, { color: e.target.value }, isSim()); });
          tx.addEventListener("change", (e) => {
            const p = parseColorInfo(e.target.value);
            if (!p.transparent) pk.value = p.hex;
            fill.style.background = p.norm;
            mutateElementStyles(el, { color: e.target.value }, isSim());
          });
          cap.append(sw, tx);
          row.appendChild(cap);
          inner.appendChild(row);
        }

        // Unified Fill capsule: [swatch] [hex] | [alpha%] | [⊘]
        const bgCol = parseColorInfo(cs.backgroundColor);
        let curBgHex = bgCol.hex;
        let curBgAlpha = bgCol.transparent ? 0 : bgCol.alpha;
        const bgRow = document.createElement("div");
        bgRow.className = "row-inline";
        bgRow.innerHTML = `<span class="label">Fill</span>`;
        const cap = document.createElement("div");
        cap.className = "color-pill";
        const sw = document.createElement("div"); sw.className = "swatch";
        const fill = document.createElement("div"); fill.className = "swatch-fill";
        fill.style.background = bgCol.transparent ? "transparent" : hexWithAlpha(curBgHex, curBgAlpha);
        const pk = document.createElement("input"); pk.type = "color"; pk.value = curBgHex;
        sw.append(fill, pk);

        const tx = document.createElement("input");
        tx.type = "text"; tx.className = "color-hex";
        tx.value = bgCol.transparent ? "transparent" : curBgHex;

        const sep1 = document.createElement("span"); sep1.className = "pill-sep";
        const alphaEl = document.createElement("span");
        alphaEl.className = "alpha-scrub";
        alphaEl.title = "Drag to scrub fill opacity";
        alphaEl.textContent = `${Math.round(curBgAlpha * 100)}%`;

        const sep2 = document.createElement("span"); sep2.className = "pill-sep";
        const tBtn = document.createElement("button");
        tBtn.className = `ghost-icon-btn ${bgCol.transparent ? "active" : ""}`;
        tBtn.innerHTML = SVG.transp;
        tBtn.title = "Transparent";

        const applyBg = () => {
          const v = curBgAlpha <= 0 ? "transparent" : hexWithAlpha(curBgHex, curBgAlpha);
          fill.style.background = v;
          tx.value = curBgAlpha <= 0 ? "transparent" : curBgHex;
          alphaEl.textContent = `${Math.round(curBgAlpha * 100)}%`;
          tBtn.classList.toggle("active", curBgAlpha <= 0);
          mutateElementStyles(el, { backgroundColor: v }, isSim());
        };
        tBtn.addEventListener("click", () => {
          curBgAlpha = curBgAlpha <= 0 ? 1 : 0;
          applyBg();
        });
        pk.addEventListener("input", (e) => {
          curBgHex = e.target.value;
          if (curBgAlpha <= 0) curBgAlpha = 1;
          applyBg();
        });
        tx.addEventListener("change", (e) => {
          const p = parseColorInfo(e.target.value);
          curBgHex = p.hex;
          curBgAlpha = p.transparent ? 0 : p.alpha;
          pk.value = p.hex;
          applyBg();
        });
        let aDrag = false, aStartX = 0, aStartVal = curBgAlpha;
        alphaEl.addEventListener("pointerdown", (e) => {
          aDrag = true; aStartX = e.clientX; aStartVal = curBgAlpha;
          try { alphaEl.setPointerCapture(e.pointerId); } catch {}
        });
        alphaEl.addEventListener("pointermove", (e) => {
          if (!aDrag) return;
          curBgAlpha = Math.max(0, Math.min(1, Math.round((aStartVal + (e.clientX - aStartX) / 100) * 20) / 20));
          applyBg();
        });
        alphaEl.addEventListener("pointerup", () => { aDrag = false; });

        cap.append(sw, tx, sep1, alphaEl, sep2, tBtn);
        bgRow.appendChild(cap);
        inner.appendChild(bgRow);
        bodyEl.appendChild(sec);
      }

      // 5. Axis-Aware Spacing (28px Scrub Cells!)
      if (!info.isSvg || info.isSvgRoot) {
        const { sec, inner } = makeElSection("spacing", "Spacing");
        const grid = document.createElement("div");
        grid.className = "row-2col";
        [
          { prop: "paddingBlock", label: "Pad Y", val: Math.round(parseFloat(cs.paddingTop) || 0), min: 0, max: 64 },
          { prop: "paddingInline", label: "Pad X", val: Math.round(parseFloat(cs.paddingLeft) || 0), min: 0, max: 64 },
          { prop: "marginTop", label: "Margin T", val: Math.round(parseFloat(cs.marginTop) || 0), min: -32, max: 64 },
          { prop: "marginBottom", label: "Margin B", val: Math.round(parseFloat(cs.marginBottom) || 0), min: -32, max: 64 },
        ].forEach((s) => {
          grid.appendChild(makeScrubCell({
            label: s.label, val: s.val, min: s.min, max: s.max, unit: "px",
            onInput: (v) => mutateElementStyles(el, { [s.prop]: `${v}px` }, isSim()),
          }));
        });
        inner.appendChild(grid);
        bodyEl.appendChild(sec);
      }

      // 6. Borders & Effects
      if (!info.isSvg || info.isSvgRoot) {
        const { sec, inner } = makeElSection("borders", "Borders & Effects");
        const bGrid = document.createElement("div");
        bGrid.className = "row-2col";
        bGrid.appendChild(makeScrubCell({
          label: "Radius", val: Math.round(parseFloat(cs.borderRadius) || 0), min: 0, max: 40, unit: "px",
          onInput: (v) => mutateElementStyles(el, { borderRadius: `${v}px` }, isSim()),
        }));
        bGrid.appendChild(makeScrubCell({
          label: "Border", val: Math.round(parseFloat(cs.borderTopWidth) || 0), min: 0, max: 8, unit: "px",
          onInput: (v) => {
            const patch = { borderWidth: `${v}px` };
            if (v > 0 && cs.borderStyle === "none") patch.borderStyle = "solid";
            mutateElementStyles(el, patch, isSim(), "borderWidth");
          },
        }));
        inner.appendChild(bGrid);

        const bcInfo = parseColorInfo(cs.borderColor);
        const bcRow = document.createElement("div");
        bcRow.className = "row-inline";
        bcRow.innerHTML = `<span class="label">Border Color</span>`;
        const bcCap = document.createElement("div"); bcCap.className = "color-pill";
        const bsw = document.createElement("div"); bsw.className = "swatch";
        const bfill = document.createElement("div"); bfill.className = "swatch-fill"; bfill.style.background = bcInfo.norm;
        const bpk = document.createElement("input"); bpk.type = "color"; bpk.value = bcInfo.hex;
        bsw.append(bfill, bpk);
        const btx = document.createElement("input"); btx.type = "text"; btx.className = "color-hex"; btx.value = bcInfo.hex;
        bpk.addEventListener("input", (e) => { btx.value = e.target.value; bfill.style.background = e.target.value; mutateElementStyles(el, { borderColor: e.target.value }, isSim()); });
        btx.addEventListener("change", (e) => {
          const p = parseColorInfo(e.target.value);
          bpk.value = p.hex; bfill.style.background = p.norm;
          mutateElementStyles(el, { borderColor: e.target.value }, isSim());
        });
        bcCap.append(bsw, btx);
        bcRow.appendChild(bcCap);
        inner.appendChild(bcRow);

        const shSeg = document.createElement("div");
        shSeg.className = "seg";
        SHADOW_PRESETS.forEach((sp) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${cs.boxShadow === sp.css ? "active" : ""}`;
          b.textContent = sp.label;
          b.addEventListener("click", () => {
            shSeg.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { boxShadow: sp.css }, isSim());
          });
          shSeg.appendChild(b);
        });
        inner.appendChild(shSeg);

        const opWrap = document.createElement("div");
        opWrap.style.marginTop = "6px";
        opWrap.appendChild(makeSliderRow({
          label: "Opacity", val: parseFloat(cs.opacity ?? 1), min: 0, max: 1, step: 0.05, unit: "",
          onInput: (v) => mutateElementStyles(el, { opacity: String(v) }, isSim()),
        }));
        inner.appendChild(opWrap);
        bodyEl.appendChild(sec);
      }

      // 7. Typography & Copy
      if (info.isTextual) {
        const { sec, inner } = makeElSection("typography", "Typography & Copy");
        const fsVal = Math.round(parseFloat(cs.fontSize) || 14);
        const fwVal = Math.round(parseFloat(cs.fontWeight) || 400);
        const lhNum = parseFloat(cs.lineHeight);
        const lhRatio = Number.isFinite(lhNum) && fsVal > 0 ? Math.round((lhNum / fsVal) * 100) / 100 : 1.5;
        const lsVal = Math.round((parseFloat(cs.letterSpacing) || 0) * 10) / 10;

        const tGrid = document.createElement("div");
        tGrid.className = "row-2col";
        tGrid.appendChild(makeScrubCell({ label: "Size", val: fsVal, min: 10, max: 72, unit: "px", onInput: (v) => mutateElementStyles(el, { fontSize: `${v}px` }, isSim()) }));
        tGrid.appendChild(makeScrubCell({ label: "Weight", val: fwVal, min: 100, max: 900, step: 100, unit: "", onInput: (v) => mutateElementStyles(el, { fontWeight: String(v) }, isSim()) }));
        tGrid.appendChild(makeScrubCell({ label: "Line Ht", val: lhRatio, min: 0.9, max: 2.4, step: 0.05, unit: "", onInput: (v) => mutateElementStyles(el, { lineHeight: String(v) }, isSim()) }));
        tGrid.appendChild(makeScrubCell({ label: "Track", val: lsVal, min: -2, max: 6, step: 0.5, unit: "px", onInput: (v) => mutateElementStyles(el, { letterSpacing: `${v}px` }, isSim()) }));
        inner.appendChild(tGrid);

        const alignRow = document.createElement("div");
        alignRow.className = "seg";
        ["left", "center", "right"].forEach((al) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${cs.textAlign === al ? "active" : ""}`;
          b.textContent = al[0].toUpperCase() + al.slice(1);
          b.addEventListener("click", () => {
            alignRow.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { textAlign: al }, isSim());
          });
          alignRow.appendChild(b);
        });
        inner.appendChild(alignRow);

        if (info.canEditText) {
          const textRow = document.createElement("div");
          textRow.className = "row";
          textRow.style.marginTop = "7px";
          textRow.innerHTML = `<div class="row-top"><span class="label">${el.children.length > 0 ? "Direct Text Node" : "Text Content"}</span></div>`;
          const ta = document.createElement("textarea");
          ta.rows = 2; ta.id = "elTextEditor";
          ta.value = el.children.length > 0 ? info.directTexts[0].nodeValue.trim() : el.textContent.trim();
          ta.addEventListener("input", (e) => mutateElementText(el, e.target.value));
          textRow.appendChild(ta);
          inner.appendChild(textRow);
        }
        bodyEl.appendChild(sec);
      }

      // 8. Interactive / Link / Form
      if (info.tag === "A" || info.isFormInput || info.tag === "BUTTON") {
        const { sec, inner } = makeElSection("interactive", "Interactive / Attrs");
        if (info.tag === "A") {
          const inp = document.createElement("input");
          inp.type = "text"; inp.placeholder = "Link href"; inp.value = el.getAttribute("href") || "";
          inp.addEventListener("change", (e) => mutateElementAttr(el, "href", e.target.value));
          inner.appendChild(Object.assign(document.createElement("div"), { className: "row" })).appendChild(inp);
        }
        if (info.isFormInput) {
          const inp = document.createElement("input");
          inp.type = "text"; inp.placeholder = "Placeholder"; inp.value = el.getAttribute("placeholder") || "";
          inp.addEventListener("change", (e) => mutateElementAttr(el, "placeholder", e.target.value));
          inner.appendChild(Object.assign(document.createElement("div"), { className: "row" })).appendChild(inp);
        }
        const curSeg = document.createElement("div");
        curSeg.className = "seg";
        ["auto", "pointer"].forEach((c) => {
          const b = document.createElement("button");
          b.className = `seg-btn ${cs.cursor === c ? "active" : ""}`;
          b.textContent = `Cursor: ${c}`;
          b.addEventListener("click", () => {
            curSeg.querySelectorAll(".seg-btn").forEach((x) => x.classList.remove("active"));
            b.classList.add("active");
            mutateElementStyles(el, { cursor: c }, isSim());
          });
          curSeg.appendChild(b);
        });
        inner.appendChild(curSeg);
        bodyEl.appendChild(sec);
      }
      return;
    }

    // Comments Tab
    if (state.tab === "comments") {
      if (state.comments.length === 0) {
        bodyEl.innerHTML = `<div class="empty-state">
          <p class="empty-lead">Click <span class="kbd-inline note">Note</span> in the header, then click any element on the page to drop a numbered instruction pin for AI handoff.</p>
        </div>`;
        return;
      }
      state.comments.forEach((c) => {
        const card = document.createElement("div");
        card.className = "comment-card";
        const head = document.createElement("div");
        head.className = "comment-head";
        const selSpan = document.createElement("span");
        selSpan.className = "comment-sel"; selSpan.title = c.selector;
        selSpan.textContent = `#${c.id} · ${c.selector}`;
        const delBtn = document.createElement("button");
        delBtn.className = "ghost-icon-btn"; delBtn.textContent = "×";
        delBtn.addEventListener("click", () => {
          c.pinEl.remove();
          state.comments = state.comments.filter((x) => x.id !== c.id);
          render();
        });
        head.append(selSpan, delBtn);
        const ta = document.createElement("textarea");
        ta.rows = 2; ta.placeholder = "Describe the change..."; ta.value = c.text;
        ta.addEventListener("input", (e) => { c.text = e.target.value; });
        card.append(head, ta);
        bodyEl.appendChild(card);
      });
      return;
    }

    // Mods Tab (Encrypted Local-Only Site Mod Persistence)
    const mv = state.modVault;

    if (!LocalEncryptedVault.isSupported()) {
      const siteBar = document.createElement("div");
      siteBar.className = "mod-site-bar";
      siteBar.innerHTML = `
        <span class="mod-site-left">${SVG.shield}<span class="mod-origin">${escHtml(location.origin)}</span></span>
        <span class="mod-pill locked">Blocked</span>
      `;
      bodyEl.appendChild(siteBar);
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = `<p class="empty-lead">Encrypted local persistence requires Web Crypto (<code>HTTPS</code> or <code>localhost</code>). Plain HTTP origins cannot store unencrypted mods.</p>`;
      bodyEl.appendChild(empty);
      return;
    }

    const staged = collectCurrentModPayload();
    const diffCount = staged.tokens.length + staged.overrides.length + staged.notes.length;
    const pillCls = mv.status === "active" ? "active" : mv.status === "locked" ? "locked" : mv.status === "paused" ? "paused" : "";
    const pillTxt = mv.status === "active" ? "Active" : mv.status === "locked" ? "Locked" : mv.status === "paused" ? "Paused" : "Unsaved";

    const siteBar = document.createElement("div");
    siteBar.className = "mod-site-bar";
    siteBar.innerHTML = `
      <span class="mod-site-left" title="${escHtml(location.origin)}">${SVG.shield}<span class="mod-origin">${escHtml(location.host || location.origin)}</span></span>
      <span class="mod-pill ${pillCls}">${pillTxt}</span>
    `;
    bodyEl.appendChild(siteBar);

    const telemetry = document.createElement("div");
    telemetry.className = "mod-telemetry";
    const summaryParts = [];
    if (staged.tokens.length) summaryParts.push(`${staged.tokens.length} token${staged.tokens.length > 1 ? "s" : ""}`);
    if (staged.overrides.length) summaryParts.push(`${staged.overrides.length} element${staged.overrides.length > 1 ? "s" : ""}`);
    if (staged.notes.length) summaryParts.push(`${staged.notes.length} note${staged.notes.length > 1 ? "s" : ""}`);
    const summaryTxt = mv.status === "locked"
      ? "Passphrase required to decrypt"
      : summaryParts.length
        ? summaryParts.join(" · ")
        : mv.updatedAt
          ? `Saved ${new Date(mv.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
          : "No staged edits yet";
    telemetry.innerHTML = `
      <span>${escHtml(summaryTxt)}</span>
      <span class="mod-vault-badge" title="Encrypted locally via AES-256-GCM (non-extractable IndexedDB key). Never leaves your browser.">${SVG.lock}<span>Local vault</span></span>
    `;
    bodyEl.appendChild(telemetry);

    const getPassValue = () => (shadow.getElementById("modPassInput")?.value || shadow.getElementById("modFilePassInput")?.value || "").trim();

    const mainSec = document.createElement("div");
    mainSec.className = "section";
    mainSec.style.cssText = "display:flex;flex-direction:column;gap:7px;padding-top:2px;";

    if (mv.status === "locked") {
      const passInp = document.createElement("input");
      passInp.type = "password";
      passInp.id = "modPassInput";
      passInp.placeholder = "Enter passphrase to unlock...";
      mainSec.appendChild(passInp);

      const ctaRow = document.createElement("div");
      ctaRow.className = "mod-cta-row";

      const unlockBtn = document.createElement("button");
      unlockBtn.type = "button";
      unlockBtn.id = "modUnlockBtn";
      unlockBtn.className = "btn btn-mod-primary";
      unlockBtn.textContent = "Unlock & Apply";
      unlockBtn.addEventListener("click", async () => {
        const pass = passInp.value;
        if (!pass) { setStatus("Enter passphrase", true); return; }
        try {
          const payload = await LocalEncryptedVault.unlock(pass);
          applyModPayload(payload);
          setStatus("Unlocked & applied site mod");
          render();
        } catch {
          setStatus("Wrong passphrase or corrupted vault", true);
        }
      });

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.id = "clearModBtn";
      clearBtn.className = "btn btn-ghost-danger";
      clearBtn.textContent = "Clear";
      clearBtn.addEventListener("click", async () => {
        await LocalEncryptedVault.clear();
        clearSessionTweaksToPristine();
        state.modVault = { status: "none", mode: "device", updatedAt: null, payload: null, error: "" };
        setStatus("Cleared local encrypted mod", "info");
        render();
      });

      ctaRow.append(unlockBtn, clearBtn);
      mainSec.appendChild(ctaRow);
    } else {
      const ctaRow = document.createElement("div");
      ctaRow.className = "mod-cta-row";

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.id = "saveModBtn";
      saveBtn.className = mv.status === "paused" ? "btn" : "btn btn-mod-primary";
      saveBtn.textContent = mv.status === "none" ? "Save Site Mod" : mv.status === "paused" ? "Update" : "Update Mod";
      saveBtn.addEventListener("click", async () => {
        try {
          const payload = collectCurrentModPayload();
          const pass = getPassValue();
          await LocalEncryptedVault.save(payload, pass || null);
          setStatus(pass ? "Encrypted & locked mod locally" : "Encrypted mod saved locally");
          render();
        } catch (err) {
          setStatus(err?.message || "Failed to encrypt mod", true);
        }
      });

      const toggleBtn = mv.status === "active" || mv.status === "paused" ? document.createElement("button") : null;
      if (toggleBtn) {
        toggleBtn.type = "button";
        toggleBtn.id = "toggleModBtn";
        toggleBtn.className = mv.status === "paused" ? "btn btn-mod-primary" : "btn";
        toggleBtn.textContent = mv.status === "active" ? "Pause" : "Resume";
        toggleBtn.addEventListener("click", async () => {
          try {
            if (mv.status === "active") {
              await LocalEncryptedVault.setEnabled(false);
              clearSessionTweaksToPristine();
              state.modVault.status = "paused";
              setStatus("Site mod paused", "info");
            } else {
              await LocalEncryptedVault.setEnabled(true);
              if (state.modVault.payload) applyModPayload(state.modVault.payload);
              state.modVault.status = "active";
              setStatus("Site mod resumed");
            }
            render();
          } catch (err) {
            setStatus(err?.message || "Toggle failed", true);
          }
        });
      }

      if (mv.status === "paused") {
        ctaRow.append(toggleBtn, saveBtn);
      } else {
        ctaRow.appendChild(saveBtn);
        if (toggleBtn) ctaRow.appendChild(toggleBtn);
      }

      const lockToggle = document.createElement("button");
      lockToggle.type = "button";
      lockToggle.id = "modLockToggleBtn";
      const hasPassLock = mv.mode === "passphrase" && mv.status !== "none";
      lockToggle.className = `mod-icon-toggle ${state.modPassExpanded || hasPassLock ? "active" : ""}`;
      lockToggle.innerHTML = SVG.key;
      lockToggle.title = hasPassLock ? "Passphrase lock active — click to update passphrase" : "Set optional passphrase lock";
      lockToggle.addEventListener("click", () => {
        state.modPassExpanded = !state.modPassExpanded;
        render();
        if (state.modPassExpanded) shadow.getElementById("modPassInput")?.focus();
      });
      ctaRow.appendChild(lockToggle);

      if (mv.status !== "none") {
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.id = "clearModBtn";
        clearBtn.className = "btn btn-ghost-danger";
        clearBtn.textContent = "Clear";
        clearBtn.addEventListener("click", async () => {
          await LocalEncryptedVault.clear();
          clearSessionTweaksToPristine();
          state.modVault = { status: "none", mode: "device", updatedAt: null, payload: null, error: "" };
          state.modPassExpanded = false;
          setStatus("Cleared local encrypted mod", "info");
          render();
        });
        ctaRow.appendChild(clearBtn);
      }

      mainSec.appendChild(ctaRow);

      if (state.modPassExpanded) {
        const passInp = document.createElement("input");
        passInp.type = "password";
        passInp.id = "modPassInput";
        passInp.placeholder = "Optional passphrase to lock mod...";
        mainSec.appendChild(passInp);
      }

      if (mv.status === "none" && diffCount === 0) {
        const tip = document.createElement("p");
        tip.className = "mod-hint";
        tip.style.margin = "0";
        tip.textContent = "Tweak tokens, styles, or notes, then save here to auto-apply on future visits.";
        mainSec.appendChild(tip);
      }
    }
    bodyEl.appendChild(mainSec);

    // Collapsible Backup & Transfer Section
    const transferSec = document.createElement("div");
    transferSec.className = "section";
    const tHead = document.createElement("div");
    tHead.className = "group-head";
    const tCol = !state.modTransferExpanded;
    tHead.innerHTML = `
      <div class="group-left">
        <span class="chev ${tCol ? "col" : ""}">${SVG.chev}</span>
        <span class="group-title">Backup &amp; Transfer</span>
      </div>
      <span class="group-count">.dcdmod.json</span>
    `;
    const tInner = document.createElement("div");
    tInner.style.display = tCol ? "none" : "flex";
    tInner.style.flexDirection = "column";
    tInner.style.gap = "7px";
    tHead.addEventListener("click", () => {
      state.modTransferExpanded = !state.modTransferExpanded;
      render();
    });

    const tHint = document.createElement("p");
    tHint.className = "mod-hint";
    tHint.style.margin = "0";
    tHint.textContent = "Encrypt and export tweaks to disk, or import a saved mod file.";
    tInner.appendChild(tHint);

    if (mv.status !== "locked" && !state.modPassExpanded) {
      const filePassInp = document.createElement("input");
      filePassInp.type = "password";
      filePassInp.id = "modFilePassInput";
      filePassInp.placeholder = "Passphrase (4+ chars) for file...";
      tInner.appendChild(filePassInp);
    }

    const fileRow = document.createElement("div");
    fileRow.className = "mod-cta-row";

    const expFileBtn = document.createElement("button");
    expFileBtn.type = "button";
    expFileBtn.id = "exportModFileBtn";
    expFileBtn.className = "btn";
    expFileBtn.style.flex = "1";
    expFileBtn.textContent = "Export";
    expFileBtn.title = "Save PBKDF2 + AES-256-GCM encrypted .dcdmod.json file to disk";
    expFileBtn.addEventListener("click", async () => {
      const pass = getPassValue();
      if (!pass || pass.length < 4) {
        setStatus("Enter a passphrase (4+ chars) to encrypt file", true);
        (shadow.getElementById("modFilePassInput") || shadow.getElementById("modPassInput"))?.focus();
        return;
      }
      try {
        const payload = state.modVault.payload || collectCurrentModPayload();
        const fileObj = await LocalEncryptedVault.encryptWithPassphrase(payload, pass);
        const blob = new Blob([JSON.stringify({ ...fileObj, format: "dcdmod", origin: location.origin }, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${(location.hostname || "site").replace(/[^a-z0-9.-]/gi, "-")}.dcdmod.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus("Exported encrypted .dcdmod.json");
      } catch (err) {
        setStatus(err?.message || "Export failed", true);
      }
    });

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.id = "modFileInput";
    fileInput.accept = ".json,.dcdmod.json";
    fileInput.style.display = "none";

    const impFileBtn = document.createElement("button");
    impFileBtn.type = "button";
    impFileBtn.id = "importModFileBtn";
    impFileBtn.className = "btn";
    impFileBtn.style.flex = "1";
    impFileBtn.textContent = "Import";
    impFileBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", async () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      const pass = getPassValue();
      if (!pass) {
        setStatus("Enter passphrase before importing file", true);
        fileInput.value = "";
        return;
      }
      try {
        const parsed = JSON.parse(await f.text());
        const payload = await LocalEncryptedVault.decryptWithPassphrase(parsed, pass);
        applyModPayload(payload);
        state.modVault.payload = payload;
        state.modVault.status = "active";
        state.modVault.updatedAt = payload.updatedAt || new Date().toISOString();
        setStatus("Imported & applied encrypted mod");
        render();
      } catch {
        setStatus("Wrong passphrase or invalid .dcdmod file", true);
      } finally {
        fileInput.value = "";
      }
    });

    fileRow.append(expFileBtn, impFileBtn, fileInput);
    tInner.appendChild(fileRow);
    transferSec.append(tHead, tInner);
    bodyEl.appendChild(transferSec);
  };

  const renderTokenRow = (key, meta) => {
    const row = document.createElement("div");
    row.dataset.tokenKey = key;
    const mod = isTokenModified(key);
    const labelText = meta.label || key;
    const displayVal = meta.unit ? `${meta.value}${meta.unit}` : String(meta.value);
    const cInfo = parseColorInfo(meta.value);

    // Compact single-line Color Capsule Row
    if (meta.category === "colors" || (cInfo.isColor && !meta.rawText)) {
      row.className = "row-inline";
      const lbl = document.createElement("span");
      lbl.className = "label";
      lbl.title = meta.kind === "computed" ? `${meta.cssProp} (${meta.sampleSelectors?.join(", ") || ""})` : `${key} (${meta.scopeSelector || ":root"})`;
      const dot = document.createElement("span");
      dot.className = "mod-dot";
      dot.style.display = mod ? "inline-block" : "none";
      const lblText = document.createElement("span");
      lblText.textContent = labelText;
      lblText.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
      lbl.append(dot, lblText);

      const cap = document.createElement("div");
      cap.className = "color-pill";
      const sw = document.createElement("div"); sw.className = "swatch";
      const fill = document.createElement("div"); fill.className = "swatch-fill";
      fill.style.background = cInfo.transparent ? "transparent" : cInfo.norm;
      const pk = document.createElement("input"); pk.type = "color"; pk.value = cInfo.hex;
      sw.append(fill, pk);
      const tx = document.createElement("input"); tx.type = "text"; tx.className = "color-hex"; tx.value = String(meta.value);

      const rstBtn = document.createElement("button");
      rstBtn.className = "ghost-icon-btn tok-reset";
      rstBtn.textContent = "↺";
      rstBtn.title = "Reset token";
      rstBtn.style.display = mod ? "inline-flex" : "none";
      rstBtn.addEventListener("click", () => {
        const init = state.initialTokens[key];
        if (init) mutateToken(key, init.value, true);
      });

      pk.addEventListener("input", (e) => {
        const curAlpha = parseColorInfo(meta.value).alpha;
        const nextVal = curAlpha < 1 ? hexWithAlpha(e.target.value, curAlpha) : e.target.value;
        tx.value = nextVal;
        fill.style.background = nextVal;
        mutateToken(key, nextVal, false);
      });
      pk.addEventListener("change", () => {
        if (state.activePill === "modified" || isTokenModified(key)) {
          const prevScroll = bodyEl.scrollTop;
          render();
          bodyEl.scrollTop = prevScroll;
        }
      });
      tx.addEventListener("change", (e) => mutateToken(key, e.target.value, true));
      cap.append(sw, tx, rstBtn);
      row.append(lbl, cap);
      return row;
    }

    // Numeric / Slider Row with custom hairline track
    row.className = "row";
    const rowTop = document.createElement("div");
    rowTop.className = "row-top";
    const lbl = document.createElement("span");
    lbl.className = "label";
    lbl.title = meta.kind === "computed" ? `${meta.cssProp} (${meta.sampleSelectors?.join(", ") || ""})` : `${key} (${meta.scopeSelector || ":root"})`;
    const dot = document.createElement("span");
    dot.className = "mod-dot";
    dot.style.display = mod ? "inline-block" : "none";
    const lblText = document.createElement("span");
    lblText.textContent = labelText;
    lblText.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
    lbl.append(dot, lblText);

    const valWrap = document.createElement("span");
    valWrap.className = "val-wrap";
    const valSpan = document.createElement("span");
    valSpan.className = "val-pill";
    valSpan.title = displayVal;
    valSpan.textContent = displayVal;
    const rstBtn = document.createElement("button");
    rstBtn.className = "ghost-icon-btn tok-reset";
    rstBtn.textContent = "↺";
    rstBtn.title = "Reset token";
    rstBtn.style.display = mod ? "inline-flex" : "none";
    rstBtn.addEventListener("click", () => {
      const init = state.initialTokens[key];
      if (init) mutateToken(key, init.value, true);
    });
    valWrap.append(valSpan, rstBtn);
    rowTop.append(lbl, valWrap);
    row.appendChild(rowTop);

    const sl = document.createElement("input");
    sl.type = "range";
    sl.min = String(Math.min(meta.min ?? 0, meta.value));
    sl.max = String(Math.max(meta.max ?? 64, meta.value));
    sl.step = String(meta.step ?? 1);
    sl.value = String(meta.value);
    syncSliderTrack(sl, Number(meta.value));
    sl.addEventListener("input", (e) => mutateToken(key, parseFloat(e.target.value), false));
    sl.addEventListener("change", () => {
      if (state.activePill === "modified") {
        const prevScroll = bodyEl.scrollTop;
        render();
        bodyEl.scrollTop = prevScroll;
      }
    });
    row.appendChild(sl);
    return row;
  };

  const renderTokenList = (container) => {
    container.innerHTML = "";
    const allKeys = Object.keys(state.tokens);
    const isSearching = Boolean(state.tokenFilter) || state.activePill !== "all";
    const unusedKeys = allKeys.filter((k) => state.tokens[k].unused);

    const filteredKeys = allKeys.filter((k) => {
      const meta = state.tokens[k];
      if (meta.unused && !isSearching && !state.showUnusedVars) return false;
      const cat = meta.category || "other";
      if (state.activePill === "modified" && !isTokenModified(k)) return false;
      if (state.activePill !== "all" && state.activePill !== "modified" && cat !== state.activePill) return false;
      if (state.tokenFilter && !k.toLowerCase().includes(state.tokenFilter) && !(meta.label || "").toLowerCase().includes(state.tokenFilter)) {
        return false;
      }
      return true;
    });

    if (!filteredKeys.length) {
      container.innerHTML = `<div class="empty-state">
        <p class="empty-lead">No matching tokens. Clear active filters or click <span class="kbd-inline">Rescan</span>.</p>
      </div>`;
      return;
    }

    const groups = [];
    const modKeys = filteredKeys.filter(isTokenModified);
    const modSet = new Set(modKeys);

    if (modKeys.length > 0 && state.activePill !== "modified") {
      groups.push(["modified", "Modified", modKeys]);
    }
    CATEGORY_ORDER.forEach((cat) => {
      // Prevent duplicating modified tokens in both Modified & Category sections
      const keys = filteredKeys.filter((k) =>
        (state.tokens[k].category || "other") === cat && (state.activePill === "modified" || !modSet.has(k))
      );
      if (keys.length) groups.push([cat, CATEGORY_LABELS[cat] || cat, keys]);
    });

    for (const [groupId, title, keys] of groups) {
      const sec = document.createElement("div");
      sec.className = "section";
      const isCol = !isSearching && state.collapsedGroups.has(groupId);
      const head = document.createElement("div");
      head.className = "group-head";
      head.innerHTML = `<span class="group-left"><span class="chev ${isCol ? "col" : ""}">${SVG.chev}</span><span class="group-title">${escHtml(title)}</span></span><span class="group-count">${keys.length}</span>`;
      const inner = document.createElement("div");
      if (isCol) inner.style.display = "none";
      head.addEventListener("click", () => {
        if (state.collapsedGroups.has(groupId)) state.collapsedGroups.delete(groupId);
        else state.collapsedGroups.add(groupId);
        const nowCol = state.collapsedGroups.has(groupId);
        inner.style.display = nowCol ? "none" : "block";
        head.querySelector(".chev").classList.toggle("col", nowCol);
      });

      const showAll = isSearching || state.expandedShowAll.has(groupId) || keys.length <= 20;
      const visible = showAll ? keys : keys.slice(0, 20);
      visible.forEach((k) => inner.appendChild(renderTokenRow(k, state.tokens[k])));

      if (!showAll) {
        const moreBtn = document.createElement("button");
        moreBtn.className = "btn btn-sm";
        moreBtn.style.cssText = "width:100%;margin-top:6px;";
        moreBtn.textContent = `Show all ${keys.length} ${title.toLowerCase()}`;
        moreBtn.addEventListener("click", () => {
          state.expandedShowAll.add(groupId);
          renderTokenList(container);
        });
        inner.appendChild(moreBtn);
      }
      sec.append(head, inner);
      container.appendChild(sec);
    }

    if (!isSearching && unusedKeys.length > 0 && !state.showUnusedVars) {
      const unusedBtn = document.createElement("button");
      unusedBtn.className = "btn btn-sm";
      unusedBtn.style.cssText = "width:100%;margin-top:4px;color:var(--dk-muted);";
      unusedBtn.textContent = `Show ${unusedKeys.length} unused CSS variables`;
      unusedBtn.addEventListener("click", () => {
        state.showUnusedVars = true;
        renderTokenList(container);
      });
      container.appendChild(unusedBtn);
    }
  };

  // --- Interaction Modes ---
  const setMode = (m) => {
    state.mode = state.mode === m ? "idle" : m;
    pickBtn.classList.toggle("active", state.mode === "pick");
    commentBtn.classList.toggle("note-active", state.mode === "comment");
    if (state.mode === "idle") hoverBox.style.display = "none";
  };
  pickBtn.addEventListener("click", () => setMode("pick"));
  commentBtn.addEventListener("click", () => setMode("comment"));

  document.addEventListener("mousemove", (e) => {
    if (isDockOwnedNode(e.target)) return;
    state.hoveredEl = e.target;
    if (state.altPressed && !dockEl.classList.contains("collapsed")) renderDistanceOverlay();
    if (state.mode === "idle") return;
    const r = e.target.getBoundingClientRect();
    Object.assign(hoverBox.style, {
      display: "block", left: `${r.left}px`, top: `${r.top}px`,
      width: `${r.width}px`, height: `${r.height}px`,
    });
  }, true);

  document.addEventListener("click", (e) => {
    if (state.mode === "idle" || isDockOwnedNode(e.target)) return;
    e.preventDefault();
    e.stopPropagation();

    if (state.mode === "pick") {
      state.gestureSeq++;
      if (e.shiftKey) {
        const idx = state.selectedEls.indexOf(e.target);
        if (idx >= 0) {
          if (state.selectedEls.length > 1) state.selectedEls.splice(idx, 1);
        } else {
          state.selectedEls.push(e.target);
        }
        state.selectedEl = state.selectedEls[state.selectedEls.length - 1] || e.target;
        state.tab = "element";
        shadow.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "element"));
        updateOverlays();
        render();
        setStatus(`Group: ${state.selectedEls.length} selected (Shift+Click more, Esc to exit)`, "info");
        return;
      }
      state.selectedEls = [e.target];
      state.selectedEl = e.target;
      state.tab = "element";
      shadow.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "element"));
      setMode("idle");
      updateOverlays();
      render();
      return;
    }

    if (state.mode === "comment") {
      const id = state.nextCommentId++;
      const sel = getUniqueSelector(e.target);
      const rect = e.target.getBoundingClientRect();
      const pin = document.createElement("div");
      pin.setAttribute("data-dcd-overlay", "true");
      pin.textContent = String(id);
      Object.assign(pin.style, {
        position: "fixed", width: "20px", height: "20px", borderRadius: "50%",
        background: "#f59e0b", color: "#0c0d10", fontWeight: "700", fontSize: "11px",
        border: "1.5px solid #0c0d10", fontVariantNumeric: "tabular-nums",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: "2147483646", boxShadow: "0 0 0 1px rgba(251,191,36,0.48), 0 3px 10px rgba(0,0,0,0.55)", pointerEvents: "none",
      });
      document.documentElement.appendChild(pin);
      state.comments.push({
        id, selector: sel, text: "", el: e.target, pinEl: pin,
        tag: e.target.tagName.toLowerCase(),
        width: Math.round(rect.width), height: Math.round(rect.height),
      });
      state.tab = "comments";
      shadow.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "comments"));
      setMode("idle");
      updateOverlays();
      render();
      const tas = bodyEl.querySelectorAll("textarea");
      if (tas.length) tas[tas.length - 1].focus();
    }
  }, true);

  document.addEventListener("dblclick", (e) => {
    if (isDockOwnedNode(e.target)) return;
    const el = e.target;
    if (VOID_OR_REPLACED.has(el.tagName) || el instanceof SVGElement) return;
    if (state.mode !== "pick" && state.selectedEl !== el) return;

    const directNodes = getDirectNonEmptyTextNodes(el);
    if (el.children.length > 0) {
      if (directNodes.length > 0) {
        state.selectedEl = el;
        state.selectedEls = [el];
        state.tab = "element";
        shadow.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === "element"));
        setMode("idle");
        updateOverlays();
        render();
        shadow.getElementById("elTextEditor")?.focus();
      }
      return;
    }
    if (!el.textContent.trim()) return;

    ensureSnapshot(el);
    const hadCE = el.hasAttribute("contenteditable");
    const prevCE = el.getAttribute("contenteditable");
    const prevText = el.textContent;
    el.setAttribute("contenteditable", "true");
    el.focus();

    const finish = (commit = true) => {
      el.removeEventListener("blur", onBlur);
      state.activeInlineEdit = null;
      if (!hadCE) el.removeAttribute("contenteditable");
      else el.setAttribute("contenteditable", prevCE);
      if (commit && el.textContent !== prevText) {
        const sel = getUniqueSelector(el);
        const prevSlot = cloneSlot(state.elementOverrides.get(sel));
        setOverrideSlot(sel, { text: el.textContent });
        pushCoalescedUndo(`${state.gestureSeq}:${sel}:inline`, () => () => {
          el.textContent = prevText;
          restoreOverrideSlot(sel, prevSlot);
        });
        render();
      }
    };
    const onBlur = () => finish(true);
    state.activeInlineEdit = { el, cancel: () => { el.removeEventListener("blur", onBlur); if (!hadCE) el.removeAttribute("contenteditable"); else el.setAttribute("contenteditable", prevCE); el.blur(); } };
    el.addEventListener("blur", onBlur);
  }, true);

  // --- Tabs, Toggle, Undo, Reset ---
  shadow.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.tab = tab.dataset.tab;
      shadow.querySelectorAll(".tab").forEach((t) => t.classList.toggle("active", t === tab));
      render();
    });
  });

  const toggleCollapse = () => {
    const collapsed = dockEl.classList.toggle("collapsed");
    collapseBtn.innerHTML = collapsed ? SVG.expand : SVG.collapse;
    if (collapsed) {
      closeExportMenu();
      setMode("idle");
      state.altPressed = false;
    } else if (dockEl.style.left) {
      const r = dockEl.getBoundingClientRect();
      dockEl.style.left = `${Math.min(Math.max(0, window.innerWidth - r.width), parseFloat(dockEl.style.left))}px`;
      dockEl.style.top = `${Math.min(Math.max(0, window.innerHeight - r.height), parseFloat(dockEl.style.top))}px`;
    }
    updateOverlays();
  };
  collapseBtn.addEventListener("click", toggleCollapse);

  // Closing hides the dock entirely (edits stay applied); the toolbar icon or Ctrl/Cmd+Shift+D brings it back.
  const logoBtn = shadow.getElementById("logoBtn");
  const LOGO_CLOSE_HOVER_MS = 900;
  let logoTimer = null;
  const disarmLogo = () => {
    clearTimeout(logoTimer);
    logoTimer = null;
    logoBtn.classList.remove("armed");
    logoBtn.removeAttribute("title");
    logoBtn.setAttribute("aria-label", "Control Dock");
  };
  const closeDock = () => {
    disarmLogo();
    closeExportMenu();
    setMode("idle");
    state.altPressed = false;
    if (window.__DCD_MESURER__?.isOpen?.()) window.__DCD_MESURER__.close();
    dockEl.classList.add("collapsed");
    collapseBtn.innerHTML = SVG.expand;
    host.style.display = "none";
    state.closed = true;
    updateOverlays();
    renderDistanceOverlay();
  };
  const reopenDock = () => {
    state.closed = false;
    host.style.display = "";
    if (dockEl.classList.contains("collapsed")) toggleCollapse();
    else updateOverlays();
  };
  const toggleDock = () => {
    if (state.closed) reopenDock();
    else toggleCollapse();
  };
  logoBtn.addEventListener("pointerenter", () => {
    clearTimeout(logoTimer);
    logoTimer = setTimeout(() => {
      logoBtn.classList.add("armed");
      logoBtn.title = "Close dock";
      logoBtn.setAttribute("aria-label", "Close dock");
    }, LOGO_CLOSE_HOVER_MS);
  });
  logoBtn.addEventListener("pointerleave", disarmLogo);
  logoBtn.addEventListener("click", () => {
    if (logoBtn.classList.contains("armed")) closeDock();
  });
  window.addEventListener("design-dock:toggle", toggleDock);

  const isTypingTarget = (node) => {
    if (!node || node.nodeType !== 1) return false;
    if (node.isContentEditable) return true;
    if (node.tagName === "TEXTAREA" || node.tagName === "SELECT") return true;
    if (node.tagName === "INPUT") {
      const t = (node.type || "text").toLowerCase();
      return !["range", "color", "checkbox", "radio", "button", "submit", "reset"].includes(t);
    }
    return false;
  };

  window.addEventListener("keydown", (e) => {
    if (e.key === "Alt" || e.altKey) {
      if (!state.altPressed) {
        state.altPressed = true;
        renderDistanceOverlay();
      }
    }
    if (e.key === "Escape" && isExportMenuOpen()) {
      e.preventDefault();
      e.stopPropagation();
      closeExportMenu(true);
      return;
    }
    if (e.key === "Escape" && state.mode !== "idle") {
      e.preventDefault();
      setMode("idle");
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "d") {
      e.preventDefault();
      toggleDock();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "z") {
      if (dockEl.classList.contains("collapsed") && !state.mesurerOpen) return;
      const deepTarget = shadow.activeElement || e.composedPath()[0];
      if (isTypingTarget(deepTarget) || isTypingTarget(document.activeElement)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      runUndo();
    }
  }, true);

  window.addEventListener("keyup", (e) => {
    if (e.key === "Alt" || !e.altKey) {
      if (state.altPressed) {
        state.altPressed = false;
        renderDistanceOverlay();
      }
    }
  }, true);
  window.addEventListener("blur", () => {
    if (state.altPressed) {
      state.altPressed = false;
      renderDistanceOverlay();
    }
  });

  shadow.getElementById("undoBtn").addEventListener("click", runUndo);

  shadow.getElementById("resetBtn").addEventListener("click", () => {
    clearSessionTweaksToPristine();
    if (state.modVault.status === "active") {
      state.modVault.status = "paused";
    }
    render();
    setStatus("Reset all changes");
  });

  // --- Multi-Format Exporters (Server + Scoped CSS Vars + Computed Tokens) ---
  const escCssComment = (s) => String(s).replace(/\*\//g, "* /");

  const getTokenPartitions = () => {
    const allKeys = Object.keys(state.tokens);
    const changed = allKeys.filter(isTokenModified);
    const varKeys = (state.fromServer ? allKeys : changed).filter((k) => state.tokens[k].kind !== "computed");
    const computedChanged = changed.filter((k) => state.tokens[k].kind === "computed");
    return { allKeys, changed, varKeys, computedChanged };
  };

  const buildElementCssOnly = () => {
    const blocks = [];
    for (const [sel, data] of state.elementOverrides.entries()) {
      const styleEntries = Object.entries(data.styles || {}).filter(([, v]) => v !== "" && v !== undefined);
      const attrEntries = Object.entries(data.attrs || {});
      if (!styleEntries.length && data.text === undefined && !attrEntries.length) continue;
      const lines = [];
      if (data.applyAll) lines.push("/* apply to all matching */");
      if (styleEntries.length) {
        lines.push(`${sel} {`);
        styleEntries.forEach(([p, v]) => lines.push(`  ${toKebab(p)}: ${v};`));
        lines.push("}");
      }
      if (data.text !== undefined) lines.push(`/* ${sel} text -> ${escCssComment(data.text)} */`);
      attrEntries.forEach(([a, v]) => lines.push(`/* ${sel} [${a}] -> ${escCssComment(v)} */`));
      blocks.push(lines.join("\n"));
    }
    return blocks.join("\n\n");
  };

  const buildComputedCssBlocks = (computedKeys) => {
    const bySel = new Map();
    computedKeys.forEach((k) => {
      const m = state.tokens[k];
      const sel = (m.sampleSelectors && m.sampleSelectors[0]) || "body";
      if (!bySel.has(sel)) bySel.set(sel, []);
      bySel.get(sel).push(`  ${m.cssProp}: ${m.unit ? `${m.value}${m.unit}` : m.value};`);
    });
    return Array.from(bySel.entries()).map(([sel, decls]) => `${sel} {\n${decls.join("\n")}\n}`).join("\n\n");
  };

  const buildCssPatch = () => {
    const { varKeys, computedChanged } = getTokenPartitions();
    const parts = [];
    if (varKeys.length) {
      const byScope = new Map();
      varKeys.forEach((k) => {
        const m = state.tokens[k];
        const scope = m.scopeSelector || ":root";
        if (!byScope.has(scope)) byScope.set(scope, []);
        const val = m.valueFormat === "rgb-triplet" ? (hexToRgbTriplet(String(m.value)) || m.value) : (m.unit ? `${m.value}${m.unit}` : m.value);
        byScope.get(scope).push(`  ${k}: ${val};`);
      });
      byScope.forEach((decls, scope) => parts.push(`${scope} {\n${decls.join("\n")}\n}`));
    }
    const compCss = buildComputedCssBlocks(computedChanged);
    if (compCss) parts.push(compCss);
    const elCss = buildElementCssOnly();
    if (elCss) parts.push(elCss);
    if (state.comments.length) {
      parts.push(state.comments.map((c) => `/* Note #${c.id} (${c.selector}): ${escCssComment(c.text || "")} */`).join("\n"));
    }
    return parts.join("\n\n") || "/* No changes recorded */";
  };

  const mapCssToTailwind = (styles) => {
    const spacingScale = { "0px": "0", "4px": "1", "8px": "2", "12px": "3", "16px": "4", "20px": "5", "24px": "6", "32px": "8", "40px": "10", "48px": "12", "64px": "16" };
    const radScale = { "0px": "rounded-none", "4px": "rounded", "6px": "rounded-md", "8px": "rounded-lg", "12px": "rounded-xl", "16px": "rounded-2xl", "24px": "rounded-3xl" };
    const weightScale = { "300": "font-light", "400": "font-normal", "500": "font-medium", "600": "font-semibold", "700": "font-bold", "800": "font-extrabold" };
    const arb = (v) => String(v).trim().replace(/\s+/g, "_");
    const cls = [];
    for (const [prop, val] of Object.entries(styles || {})) {
      if (val === "" || val === undefined) continue;
      if (prop === "display") cls.push(val);
      else if (prop === "flexDirection") cls.push(val === "column" ? "flex-col" : "flex-row");
      else if (prop === "justifyContent") cls.push(val === "space-between" ? "justify-between" : val === "center" ? "justify-center" : "justify-start");
      else if (prop === "alignItems") cls.push(val === "center" ? "items-center" : val === "stretch" ? "items-stretch" : "items-start");
      else if (prop === "gridTemplateColumns") {
        const m = String(val).match(/repeat\(\s*(\d+)/);
        cls.push(m ? `grid-cols-${m[1]}` : `grid-cols-[${arb(val)}]`);
      }
      else if (prop === "padding") cls.push(spacingScale[val] ? `p-${spacingScale[val]}` : `p-[${arb(val)}]`);
      else if (prop === "paddingBlock") cls.push(spacingScale[val] ? `py-${spacingScale[val]}` : `py-[${arb(val)}]`);
      else if (prop === "paddingInline") cls.push(spacingScale[val] ? `px-${spacingScale[val]}` : `px-[${arb(val)}]`);
      else if (prop === "marginTop") cls.push(spacingScale[val] ? `mt-${spacingScale[val]}` : `mt-[${arb(val)}]`);
      else if (prop === "marginBottom") cls.push(spacingScale[val] ? `mb-${spacingScale[val]}` : `mb-[${arb(val)}]`);
      else if (prop === "gap") cls.push(spacingScale[val] ? `gap-${spacingScale[val]}` : `gap-[${arb(val)}]`);
      else if (prop === "borderRadius") cls.push(radScale[val] || `rounded-[${arb(val)}]`);
      else if (prop === "fontWeight") cls.push(weightScale[val] || `font-[${arb(val)}]`);
      else if (prop === "fontSize") cls.push(`text-[${arb(val)}]`);
      else if (prop === "textAlign") cls.push(`text-${val}`);
      else if (prop === "color") cls.push(`text-[${arb(val)}]`);
      else if (prop === "backgroundColor") cls.push(val === "transparent" ? "bg-transparent" : `bg-[${arb(val)}]`);
      else if (prop === "borderColor") cls.push(`border-[${arb(val)}]`);
      else if (prop === "borderWidth") cls.push(`border-[${arb(val)}]`);
      else if (prop === "boxShadow") cls.push(val === "none" ? "shadow-none" : `shadow-[${arb(val)}]`);
      else if (prop === "opacity") cls.push(`opacity-[${arb(val)}]`);
      else cls.push(`[${toKebab(prop)}:${arb(val)}]`);
    }
    return cls.join(" ");
  };

  const buildAiHandoff = () => {
    const { varKeys, computedChanged } = getTokenPartitions();
    const lines = ["# Design Control Dock Handoff", `Source: ${location.href}`, ""];

    if (varKeys.length > 0) {
      lines.push(state.fromServer ? "## CSS Tokens" : "## Modified CSS Variables", "```css");
      const byScope = new Map();
      varKeys.forEach((k) => {
        const m = state.tokens[k];
        const scope = m.scopeSelector || ":root";
        if (!byScope.has(scope)) byScope.set(scope, []);
        const init = state.initialTokens[k];
        const newV = m.unit ? `${m.value}${m.unit}` : m.value;
        const oldV = init ? (init.unit ? `${init.value}${init.unit}` : init.value) : "";
        const diffNote = init && String(oldV) !== String(newV) ? ` /* was: ${oldV} */` : "";
        byScope.get(scope).push(`  ${k}: ${newV};${diffNote}`);
      });
      byScope.forEach((decls, scope) => lines.push(`${scope} {`, ...decls, "}"));
      lines.push("```");
    } else if (!computedChanged.length) {
      lines.push("## CSS Tokens", "_No token changes recorded._");
    }

    if (computedChanged.length > 0) {
      lines.push("", "## Visual Token Changes (Computed)");
      computedChanged.forEach((k) => {
        const m = state.tokens[k];
        const init = state.initialTokens[k];
        const newV = m.unit ? `${m.value}${m.unit}` : m.value;
        const oldV = init ? (init.unit ? `${init.value}${init.unit}` : init.value) : "";
        lines.push(`- **${m.label}** (\`${m.cssProp}\`): \`${oldV}\` → \`${newV}\` *(selectors: ${(m.sampleSelectors || []).map((s) => `\`${s}\``).join(", ")})*`);
      });
    }

    if (state.elementOverrides.size > 0) {
      lines.push("", "## Element Overrides");
      for (const [sel, data] of state.elementOverrides.entries()) {
        lines.push(`- \`${sel}\`${data.applyAll ? " *(apply to all matching)*" : ""}:`);
        const styleEntries = Object.entries(data.styles || {}).filter(([, v]) => v !== "" && v !== undefined);
        if (styleEntries.length) {
          lines.push("```css", `${sel} {`);
          styleEntries.forEach(([p, v]) => lines.push(`  ${toKebab(p)}: ${v};`));
          lines.push("}", "```");
        }
        if (data.text !== undefined) lines.push(`  - text: "${data.text}"`);
        Object.entries(data.attrs || {}).forEach(([a, v]) => lines.push(`  - attr \`${a}\`: \`${v}\``));
      }
    }

    if (state.comments.length > 0) {
      lines.push("", "## Pinned Notes");
      state.comments.forEach((c) => {
        lines.push(`- **#${c.id}** (\`${c.selector}\` · \`<${c.tag}>\` ${c.width}×${c.height}): ${c.text || "(no note)"}`);
      });
    }
    return lines.join("\n");
  };

  const buildTailwindExport = () => {
    const { varKeys, computedChanged } = getTokenPartitions();
    const changedVars = varKeys.filter(isTokenModified);
    const lines = ["# Tailwind Utility Hints", `Source: ${location.href}`, ""];
    if (changedVars.length) {
      lines.push("## Modified Theme Variables", "```css", "@theme {");
      changedVars.forEach((k) => {
        const m = state.tokens[k];
        lines.push(`  ${k}: ${m.unit ? `${m.value}${m.unit}` : m.value};`);
      });
      lines.push("}", "```", "");
    }
    if (computedChanged.length) {
      lines.push("## Computed Visual Class Hints");
      computedChanged.forEach((k) => {
        const m = state.tokens[k];
        const cls = mapCssToTailwind({ [toCamel(m.cssProp)]: m.unit ? `${m.value}${m.unit}` : String(m.value) });
        lines.push(`- \`${(m.sampleSelectors || [])[0] || m.label}\`: \`${cls}\``);
      });
      lines.push("");
    }
    if (state.elementOverrides.size) {
      lines.push("## Element Class Hints");
      for (const [sel, data] of state.elementOverrides.entries()) {
        const classes = mapCssToTailwind(data.styles);
        lines.push(`- \`${sel}\`${data.applyAll ? " *(all matching)*" : ""}: \`${classes || "(no class changes)"}\``);
        if (data.text !== undefined) lines.push(`  - text: "${data.text}"`);
      }
    }
    if (state.comments.length) {
      lines.push("", "## Pinned Notes");
      state.comments.forEach((c) => lines.push(`- **#${c.id}** (\`${c.selector}\`): ${c.text || "(no note)"}`));
    }
    return lines.join("\n");
  };

  const toDtcgType = (key, meta) => {
    if (meta.category === "colors") return "color";
    if (meta.unit === "ms" || meta.unit === "s") return "duration";
    if (/font-weight|weight/i.test(key)) return "fontWeight";
    if (meta.unit) return "dimension";
    return "number";
  };

  const buildDtcgJson = () => {
    const { varKeys, computedChanged } = getTokenPartitions();
    const tokens = {};
    varKeys.forEach((k) => {
      const m = state.tokens[k];
      tokens[k.replace(/^--/, "")] = { $value: m.unit ? `${m.value}${m.unit}` : m.value, $type: toDtcgType(k, m) };
    });
    const computed = {};
    computedChanged.forEach((k) => {
      const m = state.tokens[k];
      const init = state.initialTokens[k];
      computed[m.label] = {
        $value: m.unit ? `${m.value}${m.unit}` : m.value,
        $type: toDtcgType(m.cssProp, m),
        $extensions: { dcd: { property: m.cssProp, was: init ? (init.unit ? `${init.value}${init.unit}` : init.value) : null, selectors: m.sampleSelectors } },
      };
    });
    const overrides = {};
    for (const [sel, data] of state.elementOverrides.entries()) {
      const kebabStyles = {};
      Object.entries(data.styles || {}).forEach(([p, v]) => { kebabStyles[toKebab(p)] = v; });
      overrides[sel] = { ...data, styles: kebabStyles };
    }
    return JSON.stringify({ source: location.href, tokens, computed, overrides, notes: state.comments.map(({ id, selector, text }) => ({ id, selector, text })) }, null, 2);
  };

  const buildExportByFormat = () => {
    if (state.exportFormat === "css-patch") return buildCssPatch();
    if (state.exportFormat === "tailwind") return buildTailwindExport();
    if (state.exportFormat === "dtcg-json") return buildDtcgJson();
    return buildAiHandoff();
  };

  const getShotTargets = () => {
    const live = state.selectedEls.filter((n) => n && document.contains(n));
    if (live.length) return live;
    return state.selectedEl && document.contains(state.selectedEl) ? [state.selectedEl] : [];
  };

  // The footer CTA copies the export text; with an element selected it also sends a cropped PNG of it.
  const copyActiveExport = async () => {
    const meta = getExportMeta();
    const text = buildExportByFormat();
    const targets = getShotTargets();
    if (targets.length && !dockEl.classList.contains("collapsed")) {
      try {
        const shot = await captureComponentScreenshot(targets, { code: text, label: meta.label });
        if (shot) return;
      } catch (err) {
        setStatus(`Screenshot failed (${err?.message || "error"}) — copying text only`, "info");
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus(`Copied (${meta.label})`);
    } catch {
      setStatus("Clipboard blocked by browser", true);
    }
  };

  copyBtn.addEventListener("click", () => {
    closeExportMenu();
    copyActiveExport();
  });

  exportMenuBtn.addEventListener("click", () => {
    if (isExportMenuOpen()) closeExportMenu();
    else openExportMenu();
  });

  exportMenuBtn.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      openExportMenu(true);
    }
  });

  exportOpts.forEach((opt) => {
    opt.addEventListener("click", async () => {
      setExportFormat(opt.dataset.fmt);
      closeExportMenu();
      await copyActiveExport();
    });
  });

  exportMenu.addEventListener("keydown", (e) => {
    const idx = exportOpts.indexOf(shadow.activeElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      exportOpts[(idx + 1) % exportOpts.length].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      exportOpts[(idx - 1 + exportOpts.length) % exportOpts.length].focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      exportOpts[0].focus();
    } else if (e.key === "End") {
      e.preventDefault();
      exportOpts[exportOpts.length - 1].focus();
    } else if (e.key === "Tab") {
      closeExportMenu();
    }
  });

  const dismissExportOnOutside = (e) => {
    if (isExportMenuOpen() && !e.composedPath().includes(exportSplit)) {
      closeExportMenu();
    }
  };
  window.addEventListener("pointerdown", dismissExportOnOutside, true);
  window.addEventListener("click", dismissExportOnOutside, true);

  shadow.getElementById("syncBtn").addEventListener("click", async () => {
    closeExportMenu();
    try {
      const overridesObj = Object.fromEntries(state.elementOverrides.entries());
      const serializableTokens = {};
      if (state.fromServer) {
        for (const [k, m] of Object.entries(state.tokens)) {
          if (m.kind === "server" || !m.kind) {
            const { elementRefs, ...rest } = m;
            serializableTokens[k] = rest;
          }
        }
      }
      const res = await fetch(SYNC_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout ? AbortSignal.timeout(2500) : undefined,
        body: JSON.stringify({
          fromServer: state.fromServer,
          sourceUrl: location.href,
          format: state.exportFormat,
          tokens: state.fromServer ? serializableTokens : undefined,
          overrides: overridesObj,
          elementCss: buildElementCssOnly(),
          cssPatch: buildCssPatch(),
          handoff: buildAiHandoff(),
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStatus(`Synced: ${(data.written || []).join(", ")}`);
    } catch {
      setStatus("Coming soon for browser extension — use AI Handoff copy", "info");
    }
  });

  // --- Lightweight MutationObserver for SPA/Theme changes ---
  let obsTimer = null;
  const observer = new MutationObserver((muts) => {
    if (state.internalMutationDepth > 0) return;
    let addedEls = 0;
    let themeChanged = false;
    for (const m of muts) {
      if (m.type === "attributes" && (m.target === document.documentElement || m.target === document.body)) {
        themeChanged = true;
      }
      if (m.type === "childList") {
        for (const n of m.addedNodes) {
          if (n.nodeType === 1 && !isDockOwnedNode(n)) addedEls++;
        }
      }
    }
    if ((themeChanged || addedEls >= 15) && !state.rescanDirty && !state.fromServer) {
      clearTimeout(obsTimer);
      obsTimer = setTimeout(() => {
        state.rescanDirty = true;
        const rb = shadow.getElementById("rescanBtn");
        if (rb) {
          rb.style.borderColor = "rgba(240, 90, 43, 0.55)";
          const sp = rb.querySelector("span");
          if (sp) sp.textContent = "Refresh";
        }
      }, 300);
    }
  });
  observer.observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ["class", "data-theme", "data-color-mode", "data-app-tint"],
  });

  // --- Init ---
  (async () => {
    const isDockOrigin = Boolean(explicitTokensUrl) ||
      (location.hostname === "127.0.0.1" && location.port === "4321");

    if (isDockOrigin) {
      try {
        const res = await fetch(TOKENS_ENDPOINT);
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.includes("application/json")) {
          const parsed = await res.json();
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            for (const [k, m] of Object.entries(parsed)) {
              state.tokens[k] = { id: k, kind: "server", scopeSelector: ":root", ...m };
            }
            state.fromServer = true;
          }
        }
      } catch {}
    }

    if (!state.fromServer) {
      state.tokens = scanUnifiedTokens();
    }

    const serialInitial = {};
    for (const [k, m] of Object.entries(state.tokens)) {
      const { elementRefs, ...rest } = m;
      serialInitial[k] = JSON.parse(JSON.stringify(rest));
    }
    state.initialTokens = serialInitial;

    const visibleCount = Object.values(state.tokens).filter((m) => !m.unused).length;
    if (visibleCount > 24) {
      CATEGORY_ORDER.forEach((cat) => {
        if (cat !== "colors") state.collapsedGroups.add(cat);
      });
    }
    if (state.fromServer) {
      for (const [k, meta] of Object.entries(state.tokens)) applyToken(k, meta);
    }
    const loadedVault = await LocalEncryptedVault.loadOnBoot();
    if (loadedVault.status === "active" && loadedVault.payload) {
      applyModPayload(loadedVault.payload);
    }
    const reapplyActiveModOnRoute = () => {
      if (state.modVault.status === "active" && state.modVault.payload) {
        setTimeout(() => applyModOverridesOnly(state.modVault.payload), 60);
      }
    };
    window.addEventListener("popstate", reapplyActiveModOnRoute);
    window.addEventListener("hashchange", reapplyActiveModOnRoute);
    render();
  })();
})();
