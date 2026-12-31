/* Background service worker: handles the keyboard shortcuts declared in
 * manifest.json ("fill-form" and "open-popup"). Needs no DOM access, so it
 * delegates filling to content.js via chrome.scripting. */

const BADGE_CLEAR_MS = 3000;

async function badge(tabId, text, color) {
  try {
    await chrome.action.setBadgeText({ tabId, text });
    if (color) await chrome.action.setBadgeBackgroundColor({ tabId, color });
  } catch (e) { /* badge unsupported — non-fatal */ }
  if (text) {
    setTimeout(() => {
      try { chrome.action.setBadgeText({ tabId, text: "" }); } catch (e) { /* ignore */ }
    }, BADGE_CLEAR_MS);
  }
}

async function fillActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  // Ensure content.js exists (handles late loads / pages opened before install).
  try {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      files: ["content.js"],
    });
  } catch (e) { /* already injected or restricted page — fill may still work */ }
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id, allFrames: true },
      func: () => (typeof window.__qja_fill === "function" ? window.__qja_fill() : Promise.resolve(null)),
    });
    const frames = (results || []).map((r) => r?.result).filter(Boolean);
    const filled = frames.reduce((n, r) => n + (r.filled || 0), 0);
    const text = filled > 99 ? "99+" : String(filled);
    await badge(tab.id, text, filled ? "#16a34a" : "#94a3b8");
  } catch (e) { /* restricted page (chrome://, web store, etc.) — stay silent */ }
}

async function openPopup() {
  try {
    if (chrome.action.openPopup) {
      await chrome.action.openPopup();
      return;
    }
  } catch (e) { /* fall back to a normal tab */ }
  try {
    await chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?popout=1") });
  } catch (e) { /* ignore */ }
}

chrome.commands.onCommand.addListener((command) => {
  if (command === "fill-form") fillActiveTab();
  else if (command === "open-popup") openPopup();
});

// The native file dialog can close the action popup (especially on Wayland),
// which would kill the picker before it saves anything. Open resume picking in
// its own small extension window created by the service worker instead.
async function openResumePicker(slot) {
  const safeSlot = Math.max(1, Math.min(5, Number(slot) || 1));
  const url = chrome.runtime.getURL(`resume.html?slot=${safeSlot}`);
  try {
    await chrome.windows.create({ url, type: "popup", width: 520, height: 320, focused: true });
    return true;
  } catch (e) {
    try { await chrome.tabs.create({ url }); return true; } catch (e2) { return false; }
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.action === "OPEN_RESUME_PICKER") {
    openResumePicker(msg.slot).then((ok) => sendResponse({ ok })).catch(() => sendResponse({ ok: false }));
    return true; // async
  }
});
