chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !tab.url) return;
  if (/^(chrome|edge|comet|about|chrome-extension|devtools):/i.test(tab.url)) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["dock.js"],
    });
  } catch (err) {
    console.warn("Design Control Dock skipped this tab:", err?.message || err);
  }
});
