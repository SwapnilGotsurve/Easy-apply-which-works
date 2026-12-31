const ROLE_TEMPLATES = {
  software: {
    label: "Software Engineer", template: "software",
    summary: "Software engineer focused on building reliable, scalable products with clean architecture, strong testing and measurable user impact.",
    skills: "JavaScript, TypeScript, React, Node.js, SQL, Git, APIs, Testing",
  },
  data: {
    label: "Data Analyst", template: "data",
    summary: "Data analyst turning complex datasets into clear insights, dashboards and recommendations that support confident business decisions.",
    skills: "SQL, Excel, Power BI, Tableau, Python, Statistics, Data Visualization",
  },
  product: {
    label: "Product Manager", template: "product",
    summary: "Product manager who aligns customer needs, business goals and engineering execution to deliver valuable products and measurable outcomes.",
    skills: "Product Strategy, Roadmapping, User Research, Analytics, Agile, Stakeholder Management",
  },
  marketing: {
    label: "Digital Marketing", template: "marketing",
    summary: "Digital marketing specialist creating focused campaigns, compelling content and data-driven optimization across paid and organic channels.",
    skills: "SEO, SEM, Content Marketing, Social Media, Analytics, Email Marketing, Campaigns",
  },
  sales: {
    label: "Sales", template: "sales",
    summary: "Results-driven sales professional skilled in prospecting, consultative selling, pipeline management and building long-term customer relationships.",
    skills: "Prospecting, Consultative Selling, CRM, Negotiation, Pipeline Management, Account Growth",
  },
  finance: {
    label: "Finance", template: "finance",
    summary: "Finance professional with strong analytical, forecasting and reporting skills, focused on financial control, risk awareness and decision support.",
    skills: "Financial Analysis, Forecasting, Budgeting, Excel, Reporting, Risk, Accounting",
  },
};

const TEMPLATE_LABELS = {
  software: ["Software Engineer", "Clean technical layout"],
  data: ["Data Analyst", "Structured analytics layout"],
  product: ["Product Manager", "Strategic modern layout"],
  marketing: ["Digital Marketing", "Creative campaign layout"],
  sales: ["Sales", "Bold results layout"],
  finance: ["Finance", "Conservative reporting layout"],
};

const STORAGE_KEY = "qja_resume_builder";
const roleSelect = document.getElementById("roleSelect");
const templateGrid = document.getElementById("templateGrid");
const preview = document.getElementById("resumePreview");
const fieldInputs = Array.from(document.querySelectorAll("[data-resume-field]"));
const customForm = document.getElementById("customSectionForm");
const customLabel = document.getElementById("customLabel");
const customValue = document.getElementById("customValue");
const customList = document.getElementById("customSectionsList");
let selectedTemplate = "software";
let customSections = [];
let saveTimer = null;

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;",
  })[char]);
}

function textLines(value) {
  return escapeHtml(value).replace(/\n/g, "<br>");
}

function getData() {
  const data = {};
  fieldInputs.forEach((input) => { data[input.dataset.resumeField] = input.value; });
  return data;
}

function renderTemplates() {
  templateGrid.innerHTML = "";
  Object.entries(TEMPLATE_LABELS).forEach(([key, [label, description]]) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `template-card${selectedTemplate === key ? " active" : ""}`;
    button.dataset.template = key;
    button.innerHTML = `<strong>${escapeHtml(label)}</strong><span>${escapeHtml(description)}</span>`;
    button.addEventListener("click", () => {
      selectedTemplate = key;
      renderTemplates();
      renderPreview();
      saveState();
    });
    templateGrid.appendChild(button);
  });
}

function renderCustomList() {
  customList.innerHTML = "";
  customSections.forEach((section, index) => {
    const item = document.createElement("div");
    item.className = "custom-item";
    item.innerHTML = `<span><b>${escapeHtml(section.label)}</b>: ${escapeHtml(section.value)}</span><button type="button" aria-label="Remove ${escapeHtml(section.label)}">Remove</button>`;
    item.querySelector("button").addEventListener("click", () => {
      customSections.splice(index, 1);
      renderCustomList();
      renderPreview();
      saveState();
    });
    customList.appendChild(item);
  });
}

function renderPreview() {
  const data = getData();
  const role = ROLE_TEMPLATES[roleSelect.value]?.label || "Professional";
  const contact = [data.email, data.phone, data.location, data.linkedin, data.portfolio]
    .filter(Boolean).map((item) => escapeHtml(item)).join(" <span>•</span> ");
  const custom = customSections.map((section) =>
    `<section class="custom-section"><h2>${escapeHtml(section.label)}</h2><p>${textLines(section.value)}</p></section>`
  ).join("");
  preview.className = `resume template-${selectedTemplate}`;
  preview.innerHTML = `
    <h1>${escapeHtml(data.fullName || "Your Name")}</h1>
    <div class="role">${escapeHtml(data.jobTitle || role)}</div>
    <div class="contact">${contact || "email@example.com • phone • location"}</div>
    <section><h2>Professional Summary</h2><p>${textLines(data.summary)}</p></section>
    <section><h2>Skills</h2><p class="skills">${escapeHtml(data.skills)}</p></section>
    <section><h2>Experience</h2><p>${textLines(data.experience)}</p></section>
    <section><h2>Education</h2><p>${textLines(data.education)}</p></section>
    ${custom}
  `;
}

function saveState() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const state = { role: roleSelect.value, template: selectedTemplate, data: getData(), customSections };
    try { chrome.storage.local.set({ [STORAGE_KEY]: state }); } catch (e) {}
  }, 250);
}

function applyRoleDefaults(roleKey, force) {
  const role = ROLE_TEMPLATES[roleKey];
  if (!role) return;
  const summary = document.getElementById("summary");
  const skills = document.getElementById("skills");
  const jobTitle = document.getElementById("jobTitle");
  if (force || !summary.value.trim()) summary.value = role.summary;
  if (force || !skills.value.trim()) skills.value = role.skills;
  if (force || !jobTitle.value.trim()) jobTitle.value = role.label;
  selectedTemplate = role.template;
  renderTemplates();
  renderPreview();
  saveState();
}

roleSelect.addEventListener("change", () => applyRoleDefaults(roleSelect.value, false));
fieldInputs.forEach((input) => input.addEventListener("input", () => {
  renderPreview();
  saveState();
}));

document.getElementById("addSectionBtn").addEventListener("click", () => {
  customForm.hidden = false;
  customLabel.focus();
});
document.getElementById("cancelSectionBtn").addEventListener("click", () => {
  customForm.hidden = true;
  customLabel.value = "";
  customValue.value = "";
});
document.getElementById("saveSectionBtn").addEventListener("click", () => {
  const label = customLabel.value.trim();
  const value = customValue.value.trim();
  if (!label || !value) {
    customLabel.focus();
    return;
  }
  customSections.push({ label, value });
  customLabel.value = "";
  customValue.value = "";
  customForm.hidden = true;
  renderCustomList();
  renderPreview();
  saveState();
});

document.getElementById("printBtn").addEventListener("click", () => window.print());

async function loadState() {
  let state = null;
  try {
    const stored = await chrome.storage.local.get(STORAGE_KEY);
    state = stored?.[STORAGE_KEY];
  } catch (e) {}
  if (state?.data) {
    fieldInputs.forEach((input) => {
      input.value = state.data[input.dataset.resumeField] || "";
    });
    roleSelect.value = state.role || "software";
    selectedTemplate = state.template || ROLE_TEMPLATES[roleSelect.value].template;
    customSections = Array.isArray(state.customSections) ? state.customSections : [];
  } else {
    applyRoleDefaults("software", true);
  }
  renderTemplates();
  renderCustomList();
  renderPreview();
}

loadState();
