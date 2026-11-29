chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url) return;
  if (/^(chrome|edge|about|chrome-extension|devtools):/i.test(tab.url)) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["dock.js"],
    });
  } catch (err) {
    console.warn("Design Control Dock skipped this tab:", err?.message || err);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || msg.type !== "DCD_CAPTURE_VISIBLE_TAB") return false;
  (async () => {
    try {
      const windowId = sender?.tab?.windowId;
      const dataUrl = await chrome.tabs.captureVisibleTab(windowId, { format: "png" });
      sendResponse({ ok: true, dataUrl });
    } catch (err) {
      sendResponse({ ok: false, error: err?.message || String(err) });
    }
  })();
  return true;
});
