chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url) return;
  if (/^(chrome|edge|about|chrome-extension|devtools):/i.test(tab.url)) return;
  try {
    const [{ result: alreadyLoaded } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => Boolean(window.__DESIGN_DOCK_MOUNTED__ && window.__DCD_MESURER__),
    });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: alreadyLoaded ? ["dock.js"] : ["mesurer-bundle.js", "dock.js"],
    });
  } catch (err) {
    console.warn("Design Control Dock skipped this tab:", err?.message || err);
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return false;
  if (msg.type === "DCD_CAPTURE_VISIBLE_TAB") {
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
  }
  if (msg.type === "DCD_LOAD_MESURER") {
    (async () => {
      try {
        if (!sender?.tab?.id) throw new Error("Missing active tab");
        await chrome.scripting.executeScript({
          target: { tabId: sender.tab.id },
          files: ["mesurer-bundle.js"],
        });
        sendResponse({ ok: true });
      } catch (err) {
        sendResponse({ ok: false, error: err?.message || String(err) });
      }
    })();
    return true;
  }
  return false;
});
