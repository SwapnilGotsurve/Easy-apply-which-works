/* Dedicated resume picker page.
 * Opened in its own small window from the popup so the native OS file dialog
 * can't close the extension popup before the chosen file is read and saved.
 * Stored as base64 in chrome.storage.local and reused by content.js. */
const slot = Math.max(1, Math.min(5, Number(new URLSearchParams(location.search).get("slot")) || 1));
const RESUME_KEY = slot === 1 ? "__qja_resume" : `__qja_resume_${slot}`;
const ACTIVE_RESUME_KEY = "__qja_active_resume";
const MAX_RESUME_BYTES = 10 * 1024 * 1024;
const fileInput = document.getElementById("file");
const statusEl = document.getElementById("status");
const currentEl = document.getElementById("current");

function formatBytes(n) {
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function guessMime(name) {
  const ext = (String(name).split(".").pop() || "").toLowerCase();
  return {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    rtf: "application/rtf",
    txt: "text/plain",
    odt: "application/vnd.oasis.opendocument.text",
  }[ext] || "application/octet-stream";
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      const comma = dataUrl.indexOf(",");
      resolve(comma >= 0 ? dataUrl.slice(comma + 1) : "");
    };
    reader.onerror = () => reject(reader.error || new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

async function showCurrent() {
  try {
    const stored = await chrome.storage.local.get(RESUME_KEY);
    const r = stored?.[RESUME_KEY];
    if (r?.name) {
      const size = formatBytes(r.size);
      currentEl.textContent = size ? `Current: ${r.name} · ${size}` : `Current: ${r.name}`;
    } else {
      currentEl.textContent = "No resume saved yet.";
    }
  } catch (e) { /* ignore */ }
}
showCurrent();

async function closePicker() {
  // Only remove the dedicated popup window we opened. If this page somehow
  // runs in a normal tab, close just that tab — never the user's window.
  try {
    const win = await chrome.windows.getCurrent({ populate: true });
    if (win?.type === "popup" && win.id != null) {
      await chrome.windows.remove(win.id);
      return;
    }
  } catch (e) { /* fall through */ }
  try {
    const tab = await chrome.tabs.getCurrent();
    if (tab?.id != null) {
      await chrome.tabs.remove(tab.id);
      return;
    }
  } catch (e) { /* fall through */ }
  try { window.close(); } catch (e) { /* ignore */ }
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  if (file.size > MAX_RESUME_BYTES) {
    statusEl.className = "err";
    statusEl.textContent = `Resume is too large (${formatBytes(file.size)}). Max 10 MB.`;
    fileInput.value = "";
    return;
  }
  statusEl.className = "";
  statusEl.textContent = "Saving resume…";
  try {
    const data = await readFileAsBase64(file);
    if (!data) throw new Error("empty file");
    const resume = {
      name: file.name || "resume.pdf",
      type: file.type || guessMime(file.name || ""),
      size: file.size,
      lastModified: file.lastModified || Date.now(),
      data,
      savedAt: Date.now(),
    };
    await chrome.storage.local.set({ [RESUME_KEY]: resume, [ACTIVE_RESUME_KEY]: slot });
    const size = formatBytes(resume.size);
    currentEl.textContent = size ? `Current: ${resume.name} · ${size}` : `Current: ${resume.name}`;
    statusEl.className = "ok";
    statusEl.textContent = `Saved ✓ ${resume.name} — closing…`;
    // Give the success message a moment, then close this picker.
    setTimeout(closePicker, 700);
  } catch (e) {
    statusEl.className = "err";
    statusEl.textContent = "Could not save resume — try a smaller file or check browser storage.";
    fileInput.value = "";
  }
});
