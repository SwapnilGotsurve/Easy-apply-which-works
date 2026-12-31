// ============================================================
// DEFAULT (empty) PROFILE — no hard-coded personal data.
// First time you open the extension popup, fill in your info
// once and click "Save info". It is stored in
// chrome.storage.local and reused on every page via Start Filling.
// To reset, use "Clear saved info" in the popup.
// ============================================================
// Exported for the popup (popup.html loads this file).
const DEFAULT_PROFILE = {
  firstName: "",
  lastName: "",
  fullName: "",
  email: "",
  phone: "",
  address: "",
  street: "",
  city: "",
  state: "",
  zip: "",
  country: "",
  dob: "",
  gender: "",
  jobTitle: "",
  company: "",
  experience: "",
  currentCTC: "",
  expectedCTC: "",
  noticePeriod: "",
  linkedin: "",
  github: "",
  portfolio: "",
  website: "",
  skills: "", // comma-separated, e.g. "JavaScript, React, SQL"
  summary: "",
  coverLetter: "",
  authorization: "", // work authorization / visa sponsorship helper
  // User-defined fields: [{ id, label, value }] — e.g. SSC year, SSC percentage
  customFields: []
};
