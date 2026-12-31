/* Popup: Start Filling button + editable profile stored in chrome.storage.local */
const FIELDS = [
  ["firstName", "First name"], ["lastName", "Last name"],
  ["fullName", "Full name"], ["email", "Email"],
  ["phone", "Phone"], ["address", "Address"],
  ["street", "Street"], ["city", "City"],
  ["state", "State"], ["zip", "ZIP / PIN"],
  ["country", "Country"], ["dob", "DOB (YYYY-MM-DD)"],
  ["gender", "Gender"], ["jobTitle", "Job title"],
  ["company", "Company"], ["experience", "Experience"],
  ["currentCTC", "Current CTC"], ["expectedCTC", "Expected CTC"],
  ["noticePeriod", "Notice period"], ["linkedin", "LinkedIn"],
  ["github", "GitHub"], ["portfolio", "Portfolio"],
  ["website", "Website"], ["skills", "Skills (comma separated)", "textarea"],
  ["summary", "Summary", "textarea"], ["coverLetter", "Cover letter", "textarea"],
  ["authorization", "Work authorization"],
];

const form = document.getElementById("form");
const status = document.getElementById("status");
const detailsEl = document.getElementById("profileDetails");
const firstRunHint = document.getElementById("firstRunHint");
const draftHint = document.getElementById("draftHint");
const customList = document.getElementById("customList");
const customLabel = document.getElementById("customLabel");
const customValue = document.getElementById("customValue");
const addCustomBtn = document.getElementById("addCustomBtn");

// Five resume slots stored as base64 in chrome.storage.local under __ keys so
// the profile readers ignore them. One slot is marked active.
const RESUME_KEYS = ["__qja_resume", "__qja_resume_2", "__qja_resume_3", "__qja_resume_4", "__qja_resume_5"];
const ACTIVE_RESUME_KEY = "__qja_active_resume";
const resumeSlotsEl = document.getElementById("resumeSlots");
const resumeHint = document.getElementById("resumeHint");
let savedResumes = {};
let activeResumeSlot = 1;

let customFields = [];
let customSeq = 0;

// Pop-out mode: when opened as a full tab (?popout=1) the page persists
// across tab/window switches, so copy-paste never closes it.
try {
  if (new URLSearchParams(location.search).has("popout")) {
    document.body.classList.add("popout");
    const po = document.getElementById("popoutBtn");
    if (po) po.style.display = "none";
  }
} catch (e) { /* non-browser env */ }

// ---- Unsaved-typing draft (survives popup auto-close) ----
// Chrome closes extension popups on any focus loss — by design it cannot be
// prevented. So every keystroke is auto-saved to chrome.storage.session
// (separate from the saved profile in .local) and restored on reopen.
const DRAFT_KEY = "qja_draft";
const SAVE_TS_KEY = "__qja_savedAt";
async function sessionGet() {
  try {
    if (chrome.storage?.session) return await chrome.storage.session.get(DRAFT_KEY);
  } catch (e) { /* session storage unavailable */ }
  return {};
}
async function sessionSet(draft) {
  try {
    if (chrome.storage?.session) await chrome.storage.session.set({ [DRAFT_KEY]: draft });
  } catch (e) { /* ignore — worst case draft is lost, saved profile unaffected */ }
}
async function sessionClear() {
  try {
    if (chrome.storage?.session) await chrome.storage.session.remove(DRAFT_KEY);
  } catch (e) { /* ignore */ }
}
function collectForm() {
  const data = {};
  document.querySelectorAll("[data-key]").forEach((el) => (data[el.dataset.key] = el.value));
  return data;
}
function collectDraft() {
  return {
    values: collectForm(),
    customFields: customFields.map((item) => ({ ...item })),
    updatedAt: Date.now(),
  };
}
let draftTimer = null;
let draftRevision = 0;
function cancelDraftSave() {
  clearTimeout(draftTimer);
  draftTimer = null;
  draftRevision += 1;
}
function scheduleDraftSave() {
  clearTimeout(draftTimer);
  const revision = ++draftRevision;
  draftTimer = setTimeout(async () => {
    if (revision !== draftRevision) return;
    await sessionSet(collectDraft());
    if (revision !== draftRevision) return;
    if (draftHint) {
      draftHint.style.display = "block";
      draftHint.textContent = "Typing auto-saved — safe to switch tabs, nothing is lost.";
    }
  }, 350);
}

// Build standard inputs
for (const [key, label, kind] of FIELDS) {
  const l = document.createElement("label");
  l.textContent = label;
  const isTextarea = kind === "textarea";
  const inp = isTextarea ? document.createElement("textarea") : document.createElement("input");
  inp.id = "f_" + key;
  inp.dataset.key = key;
  if (key === "skills") {
    inp.placeholder = "e.g. JavaScript, React, Node.js, SQL, Git";
    inp.rows = 2;
  }
  if (key === "authorization") {
    inp.placeholder = "e.g. Yes / No / Citizen / Require sponsorship";
  }
  if (isTextarea) l.classList.add("full");
  l.appendChild(inp);
  form.appendChild(l);
}

// ---- Custom fields (e.g. SSC year, SSC percentage) ----
function newCustomId() {
  customSeq += 1;
  return `custom_${Date.now().toString(36)}_${customSeq}`;
}

function cleanText(value) {
  return value == null ? "" : String(value).trim();
}

function normalizeCustomFields(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  list.forEach((raw) => {
    if (!raw || typeof raw !== "object") return;
    const label = cleanText(raw.label);
    const value = cleanText(raw.value);
    if (!label && !value) return;
    let id = typeof raw.id === "string" && raw.id ? raw.id : newCustomId();
    if (seen.has(id)) id = newCustomId();
    seen.add(id);
    out.push({ id, label, value });
  });
  return out;
}

function renderCustomFields() {
  if (!customList) return;
  customList.innerHTML = "";

  if (!customFields.length) {
    const empty = document.createElement("div");
    empty.className = "custom-empty";
    empty.textContent = "No extra fields added yet.";
    customList.appendChild(empty);
    return;
  }

  customFields.forEach((item) => {
    const row = document.createElement("div");
    row.className = "custom-item";
    row.dataset.customId = item.id;

    const labelInput = document.createElement("input");
    labelInput.type = "text";
    labelInput.placeholder = "Field name";
    labelInput.value = item.label || "";
    labelInput.dataset.customProp = "label";
    labelInput.setAttribute("aria-label", "Field name");

    const valueInput = document.createElement("input");
    valueInput.type = "text";
    valueInput.placeholder = "Value";
    valueInput.value = item.value || "";
    valueInput.dataset.customProp = "value";
    valueInput.setAttribute("aria-label", "Field value");

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "custom-remove";
    remove.title = "Remove field";
    remove.setAttribute("aria-label", "Remove field");
    remove.textContent = "×";

    row.appendChild(labelInput);
    row.appendChild(valueInput);
    row.appendChild(remove);
    customList.appendChild(row);
  });
}

function addCustomField() {
  const label = customLabel.value.trim();
  const value = customValue.value.trim();
  if (!label) {
    customLabel.focus();
    return;
  }
  if (!value) {
    customValue.focus();
    return;
  }
  customFields.push({ id: newCustomId(), label, value });
  customLabel.value = "";
  customValue.value = "";
  renderCustomFields();
  scheduleDraftSave();
  customLabel.focus();
}

addCustomBtn?.addEventListener("click", addCustomField);
customLabel?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { event.preventDefault(); addCustomField(); }
});
customValue?.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { event.preventDefault(); addCustomField(); }
});
customList?.addEventListener("input", (event) => {
  const target = event.target;
  const row = target?.closest?.(".custom-item");
  if (!row) return;
  const item = customFields.find((entry) => entry.id === row.dataset.customId);
  if (!item) return;
  const prop = target.dataset.customProp;
  if (prop === "label" || prop === "value") item[prop] = target.value;
  scheduleDraftSave();
});
customList?.addEventListener("click", (event) => {
  const remove = event.target?.closest?.(".custom-remove");
  if (!remove) return;
  const row = remove.closest(".custom-item");
  if (!row) return;
  customFields = customFields.filter((entry) => entry.id !== row.dataset.customId);
  renderCustomFields();
  scheduleDraftSave();
});

function hasValue(value) {
  if (value == null) return false;
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.some((item) => hasValue(item));
  if (typeof value === "object") return Object.values(value).some((item) => hasValue(item));
  return true;
}

function isEmptyProfile(obj) {
  return !obj || !Object.entries(obj).some(([key, value]) => !key.startsWith("__") && hasValue(value));
}

function formatBytes(n) {
  if (!Number.isFinite(n) || n <= 0) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

function slotKey(slot) {
  return RESUME_KEYS[slot - 1];
}

function renderResumeSlots() {
  if (!resumeSlotsEl) return;
  resumeSlotsEl.innerHTML = "";
  for (let slot = 1; slot <= 5; slot++) {
    const resume = savedResumes[slotKey(slot)];
    const hasFile = Boolean(resume?.name);
    const isActive = activeResumeSlot === slot;

    const row = document.createElement("div");
    row.className = `resume-slot${isActive ? " active" : ""}`;

    const radioLabel = document.createElement("label");
    radioLabel.className = "resume-radio";
    radioLabel.title = `Use Resume ${slot} as the active resume`;
    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = "activeResume";
    radio.checked = isActive;
    radio.addEventListener("change", async () => {
      if (!radio.checked) return;
      activeResumeSlot = slot;
      renderResumeSlots();
      try { await chrome.storage.local.set({ [ACTIVE_RESUME_KEY]: slot }); } catch (e) { /* ignore */ }
    });
    const radioText = document.createElement("span");
    radioText.textContent = `Resume ${slot}`;
    radioLabel.appendChild(radio);
    radioLabel.appendChild(radioText);
    row.appendChild(radioLabel);

    const name = document.createElement("span");
    name.className = `resume-slot-name${hasFile ? "" : " empty"}`;
    const size = hasFile ? formatBytes(resume.size) : "";
    name.textContent = hasFile ? `${resume.name}${size ? ` · ${size}` : ""}` : "No file chosen";
    name.title = resume?.name || "";
    row.appendChild(name);

    const choose = document.createElement("button");
    choose.type = "button";
    choose.className = "minibtn";
    choose.textContent = hasFile ? "Replace" : "Choose";
    choose.addEventListener("click", () => openResumePicker(slot));
    row.appendChild(choose);

    if (hasFile) {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "minibtn";
      remove.textContent = "Remove";
      remove.addEventListener("click", async () => {
        const wasActive = activeResumeSlot === slot;
        try { await chrome.storage.local.remove(slotKey(slot)); } catch (e) { /* ignore */ }
        delete savedResumes[slotKey(slot)];
        if (wasActive) {
          const fallback = [1, 2, 3, 4, 5].find((other) => other !== slot && savedResumes[slotKey(other)]?.name);
          if (fallback) {
            activeResumeSlot = fallback;
            try { await chrome.storage.local.set({ [ACTIVE_RESUME_KEY]: fallback }); } catch (e) { /* ignore */ }
          }
        }
        renderResumeSlots();
      });
      row.appendChild(remove);
    }

    resumeSlotsEl.appendChild(row);
  }
}

async function openResumePicker(slot) {
  if (resumeHint) resumeHint.textContent = `Opening Resume ${slot} picker…`;
  try {
    const res = await chrome.runtime.sendMessage({ action: "OPEN_RESUME_PICKER", slot });
    if (!res?.ok) throw new Error("picker failed");
  } catch (e) {
    try {
      await chrome.windows.create({
        url: chrome.runtime.getURL(`resume.html?slot=${slot}`),
        type: "popup",
        width: 520,
        height: 320,
        focused: true,
      });
    } catch (e2) {
      if (resumeHint) resumeHint.textContent = "Could not open resume picker — try again or use Open in tab.";
    }
  }
}

async function loadResumes() {
  try {
    const stored = await chrome.storage.local.get([ACTIVE_RESUME_KEY, ...RESUME_KEYS]);
    savedResumes = {};
    RESUME_KEYS.forEach((key) => { savedResumes[key] = stored?.[key] || null; });
    activeResumeSlot = Math.max(1, Math.min(5, Number(stored?.[ACTIVE_RESUME_KEY]) || 1));
  } catch (e) {
    savedResumes = {};
    activeResumeSlot = 1;
  }
  renderResumeSlots();
}

async function loadProfile() {
  let stored = {};
  try { stored = await chrome.storage.local.get(null); } catch (e) {}
  const base = (typeof DEFAULT_PROFILE !== "undefined" ? DEFAULT_PROFILE : {});
  const savedAt = stored[SAVE_TS_KEY] || 0;

  let draft = null;
  try {
    const d = await sessionGet();
    const cand = d && d[DRAFT_KEY];
    const values = cand?.values && typeof cand.values === "object" ? Object.values(cand.values) : [];
    const hasDraft = values.some((v) => (v || "").trim?.() !== "")
      || (Array.isArray(cand?.customFields) && cand.customFields.some((f) => f && (cleanText(f.label) || cleanText(f.value))));
    if (hasDraft && (isEmptyProfile(stored) || (cand.updatedAt || 0) > savedAt)) draft = cand;
  } catch (e) { /* no draft */ }

  const merged = { ...base, ...stored, ...(draft?.values || {}) };
  document.querySelectorAll("[data-key]").forEach((el) => {
    el.value = merged[el.dataset.key] || "";
  });

  if (draft && Array.isArray(draft.customFields)) {
    customFields = normalizeCustomFields(draft.customFields);
  } else {
    customFields = normalizeCustomFields(stored.customFields);
  }
  renderCustomFields();

  if (draft && draftHint) {
    draftHint.style.display = "block";
    draftHint.textContent = "Restored your unsaved typing — click Save info to keep it.";
  }

  // First-run flow: nothing saved yet -> prompt user to fill + save once.
  const firstRun = isEmptyProfile(stored);
  if (firstRunHint) firstRunHint.style.display = firstRun ? "block" : "none";
  if (detailsEl) detailsEl.open = firstRun ? true : detailsEl.open;
  if (firstRun) status.textContent = "No saved info yet — fill below and click Save info.";
  return { stored, firstRun };
}
loadProfile();
loadResumes();
form.addEventListener("input", scheduleDraftSave);

// Reflect picks made in the separate picker window while this page stays open
// (side panel / pop-out tab).
try {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    let changed = false;
    let addedName = "";
    RESUME_KEYS.forEach((key) => {
      if (changes?.[key]) {
        savedResumes[key] = changes[key].newValue || null;
        changed = true;
        if (changes[key].newValue?.name) addedName = changes[key].newValue.name;
      }
    });
    if (changes?.[ACTIVE_RESUME_KEY]) {
      activeResumeSlot = Math.max(1, Math.min(5, Number(changes[ACTIVE_RESUME_KEY].newValue) || 1));
      changed = true;
    }
    if (changed) {
      renderResumeSlots();
      if (addedName && resumeHint) {
        resumeHint.textContent = `Saved ✓ ${addedName} — the active resume is used when you fill or upload.`;
      }
    }
  });
} catch (e) { /* ignore */ }

// Persistent surfaces: pop-out tab and side panel stay open while the user
// copies data from other tabs/windows (extension popups always close on blur).
document.getElementById("popoutBtn")?.addEventListener("click", async () => {
  try {
    await sessionSet(collectDraft());
    await chrome.tabs.create({ url: chrome.runtime.getURL("popup.html?popout=1") });
    window.close();
  } catch (e) {
    status.textContent = "Could not open tab — your typing was auto-saved.";
  }
});

document.getElementById("buildResumeBtn")?.addEventListener("click", async () => {
  try {
    await chrome.tabs.create({ url: chrome.runtime.getURL("builder.html") });
  } catch (e) {
    status.textContent = "Could not open the resume builder.";
  }
});
document.getElementById("sidePanelBtn")?.addEventListener("click", async () => {
  try {
    if (!chrome.sidePanel?.open) throw new Error("unsupported");
    await sessionSet(collectDraft());
    try { await chrome.sidePanel.setOptions({ path: "popup.html", enabled: true }); } catch (e) { /* optional */ }
    const win = await chrome.windows.getCurrent();
    await chrome.sidePanel.open({ windowId: win.id });
    window.close();
  } catch (e) {
    status.textContent = 'Side panel unavailable here — use "Open in tab" instead.';
  }
});

document.getElementById("saveBtn").addEventListener("click", async () => {
  cancelDraftSave();
  const data = {};
  document.querySelectorAll("[data-key]").forEach((el) => (data[el.dataset.key] = el.value.trim()));
  // Normalize skills to a clean comma-separated list: "a, b, c"
  if (data.skills) {
    data.skills = data.skills.split(",").map((s) => s.trim()).filter(Boolean).join(", ");
    const skillsEl = document.querySelector('[data-key="skills"]');
    if (skillsEl) skillsEl.value = data.skills;
  }
  // Auto-derive fullName so single "Full name" fields still work.
  if (!data.fullName && (data.firstName || data.lastName)) {
    data.fullName = `${data.firstName || ""} ${data.lastName || ""}`.trim();
    const fullEl = document.querySelector('[data-key="fullName"]');
    if (fullEl) fullEl.value = data.fullName;
  }
  if (!data.firstName && !data.lastName && !data.email && !data.phone) {
    status.textContent = "Please fill at least name, email or phone before saving.";
    return;
  }

  const cleanedCustom = normalizeCustomFields(customFields);
  customFields = cleanedCustom;
  renderCustomFields();
  data.customFields = cleanedCustom.map((item) => ({ id: item.id, label: item.label, value: item.value }));

  try {
    await chrome.storage.local.set(data);
    try { await chrome.storage.local.set({ [SAVE_TS_KEY]: Date.now() }); } catch (e) { /* ignore */ }
  } catch (e) {
    status.textContent = "Could not save — browser storage is unavailable.";
    return;
  }
  await sessionClear();
  if (draftHint) draftHint.style.display = "none";
  if (firstRunHint) firstRunHint.style.display = "none";
  status.textContent = "Saved ✓ — now click Start Filling on any job form.";
});

document.getElementById("clearBtn").addEventListener("click", async () => {
  cancelDraftSave();
  // Clear saved profile info but keep the chosen resume files.
  const keepResumes = {};
  let active = 1;
  try {
    const stored = await chrome.storage.local.get([ACTIVE_RESUME_KEY, ...RESUME_KEYS]);
    RESUME_KEYS.forEach((key) => { if (stored[key]) keepResumes[key] = stored[key]; });
    active = Math.max(1, Math.min(5, Number(stored[ACTIVE_RESUME_KEY]) || 1));
  } catch (e) {}
  try {
    await chrome.storage.local.clear();
    await chrome.storage.local.set({ ...keepResumes, [ACTIVE_RESUME_KEY]: active });
  } catch (e) {}
  await sessionClear();
  document.querySelectorAll("[data-key]").forEach((el) => (el.value = ""));
  customFields = [];
  renderCustomFields();
  if (draftHint) draftHint.style.display = "none";
  if (firstRunHint) firstRunHint.style.display = "block";
  if (detailsEl) detailsEl.open = true;
  status.textContent = "Cleared. Fill and Save again to reuse.";
});

function resumeSummary(resume) {
  if (!resume) return "";
  if (resume.attached) return `Resume attached ✓ (${resume.name})`;
  if (resume.reason === "already-set") return `Resume already attached (${resume.name})`;
  if (resume.reason === "no-upload-field") return "Resume upload field not found";
  if (resume.reason === "attach-failed" || resume.reason === "bad-resume") return "Could not attach resume";
  return ""; // no resume saved -> don't mention it
}

function pickResumeResult(frames) {
  const rs = (frames || []).map((f) => f?.resume).filter(Boolean);
  return rs.find((r) => r.attached)
    || rs.find((r) => r.reason === "already-set")
    || rs.find((r) => r.reason === "attach-failed" || r.reason === "bad-resume")
    || rs.find((r) => r.reason === "no-upload-field")
    || null;
}

document.getElementById("uploadResumeBtn").addEventListener("click", async () => {
  status.textContent = "Uploading resume…";
  try {
    let stored = {};
    try { stored = await chrome.storage.local.get([ACTIVE_RESUME_KEY, ...RESUME_KEYS]); } catch (e) {}
    const slot = Math.max(1, Math.min(5, Number(stored?.[ACTIVE_RESUME_KEY]) || 1));
    if (!stored?.[RESUME_KEYS[slot - 1]]?.data) {
      status.textContent = "Choose a resume file first (see box above), then click Upload Resume.";
      return;
    }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) { status.textContent = "No active tab."; return; }
    // Ensure content script is present in every frame.
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["content.js"] });
    } catch (e) { /* already injected or restricted page */ }
    let results = [];
    try {
      const execResults = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => (typeof window.__qja_uploadResume === "function"
          ? window.__qja_uploadResume({ force: true })
          : Promise.resolve(null)),
      });
      results = (execResults || []).map((r) => r?.result).filter(Boolean);
    } catch (e) { /* executeScript blocked — fall back to messaging */ }
    if (!results.length) {
      try {
        const r = await chrome.tabs.sendMessage(tab.id, { action: "UPLOAD_RESUME", force: true });
        if (r) results = [r];
      } catch (e) { /* ignore */ }
    }
    const hit = results.find((r) => r?.attached);
    if (hit) {
      status.textContent = `Resume attached ✓ (${hit.name})`;
      return;
    }
    if (results.some((r) => r?.reason === "no-upload-field")) {
      status.textContent = "No resume upload field found on this page.";
    } else if (results.some((r) => r?.reason === "bad-resume")) {
      status.textContent = "Saved resume could not be read — choose it again above.";
    } else if (results.some((r) => r?.reason === "attach-failed")) {
      status.textContent = "Found an upload field but could not attach the resume.";
    } else if (results.some((r) => r?.reason === "no-resume")) {
      status.textContent = "Choose a resume file first (see box above), then click Upload Resume.";
    } else {
      status.textContent = "Could not upload resume here (try reloading the page).";
    }
  } catch (e) {
    status.textContent = "Could not upload resume here (try reloading the page).";
  }
});

document.getElementById("fillBtn").addEventListener("click", async () => {
  status.textContent = "Filling…";
  try {
    // Block fill when nothing has been saved yet (first-run).
    let stored = {};
    try { stored = await chrome.storage.local.get(null); } catch (e) {}
    if (isEmptyProfile(stored)) {
      if (firstRunHint) firstRunHint.style.display = "block";
      if (detailsEl) detailsEl.open = true;
      status.textContent = "Save your info first, then click Start Filling.";
      return;
    }
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) { status.textContent = "No active tab."; return; }
    // Ensure content script is injected (handles SPAs / late loads,
    // Shadow-DOM pages like SmartRecruiters oneclick-ui, and iframes)
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["content.js"] });
    } catch (e) { /* already injected — ignore */ }
    // Run fill in EVERY frame (top + iframes). tabs.sendMessage only reaches
    // the top frame, so forms inside iframes would be missed.
    let res = null;
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => (typeof window.__qja_fill === "function" ? window.__qja_fill() : Promise.resolve(null)),
      });
      const frames = (results || []).map((r) => r?.result).filter(Boolean);
      if (frames.length) {
        res = frames.reduce((acc, r) => ({
          filled: (acc.filled || 0) + (r.filled || 0),
          skipped: (acc.skipped || 0) + (r.skipped || 0),
          total: (acc.total || 0) + (r.total || 0),
          details: [...(acc.details || []), ...(r.details || [])],
          noProfile: acc.noProfile && r.noProfile,
        }), { filled: 0, skipped: 0, total: 0, details: [], noProfile: true });
        if (res.total > 0) res.noProfile = false;
        res.resume = pickResumeResult(frames);
      }
    } catch (e) { /* executeScript blocked — fall back to messaging */ }
    if (!res) {
      try { res = await chrome.tabs.sendMessage(tab.id, { action: "FILL" }); }
      catch (e) { res = null; }
    }
    if (res?.noProfile) {
      if (firstRunHint) firstRunHint.style.display = "block";
      if (detailsEl) detailsEl.open = true;
      status.textContent = "No saved info — fill above and click Save info first.";
    } else {
      const parts = [];
      if (res?.filled) parts.push(`Filled ${res.filled} field(s) ✓${res.skipped || 0 ? ` (${res.skipped} already had values)` : ""}`);
      const resumeMsg = resumeSummary(res?.resume);
      if (resumeMsg) parts.push(resumeMsg);
      status.textContent = parts.length ? parts.join(" · ") : "No matching fields found on this page.";
    }
  } catch (e) {
    status.textContent = "Could not fill here (try reloading the page).";
  }
});
