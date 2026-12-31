# Quick Job Apply Autofill

**Stop retyping your details on every job application.**

A tiny Chrome extension that fills job application forms in one click — name, contact info, work history, salary expectations, skills, cover letter — and attaches your saved resume automatically.

Works on **Workday, Greenhouse, Lever, SmartRecruiters** and most custom job forms. Your data never leaves your browser.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-2563eb)](manifest.json)
[![Chrome](https://img.shields.io/badge/Chrome-Chromium-16a34a)](https://www.google.com/chrome/)
[![Local only](https://img.shields.io/badge/Data-100%25%20local-0f172a)](#privacy)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## Screenshots

| Fill & resume | Your profile |
| :---: | :---: |
| ![Extension popup](screenshots/popup.png) | ![Profile fields](screenshots/profile.png) |

## Features

- **One-click autofill** — saves your profile once, fills any application form with **Start Filling**.
- **Resume slots** - save up to five resumes (PDF / DOC / DOCX, up to 10 MB), pick one as **Active**, and it's attached automatically on every application.
- **Resume builder** — create a role-specific resume from six templates (Software Engineer, Data Analyst, Product Manager, Digital Marketing, Sales and Finance), then print/save it as PDF.
- **Custom sections** — click the plus button to append a user-defined label and value section to the end of your resume.
- **27 profile fields** - name, email, phone, address, DOB, gender, job title, company, experience, CTC, notice period, LinkedIn, GitHub, portfolio, website, skills, summary, cover letter, work authorization and more.
- **Additional fields** - click **+** to add your own label/value inputs (for example, SSC year and SSC percentage). They are saved with your profile and used by autofill.
- **Smart field matching** — recognizes labels, placeholders, `autocomplete` attributes and nearby text.
- **Modern site support** — plain HTML, React / Angular / Vue apps, Shadow DOM, custom elements and iframes.
- **All frames filled** — handles forms embedded inside iframes.
- **Stays open when you need it** — *Open in tab* or *Side panel* keeps the UI open while you switch windows, and unsaved typing is auto-saved as a draft.
- **Keyboard shortcuts** — `Alt+Shift+F` to fill, `Alt+Shift+A` to open the popup.

## Install

Takes under a minute. No build step, no dependencies.

1. Clone the repo:
   ```bash
   git clone https://github.com/Pritamawatade/Easy-apply-which-works.git
   cd autofill_extension
   ```
2. Open `chrome://extensions` in Chrome (or any Chromium browser: Edge, Brave, Arc).
3. Turn on **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the `autofill_extension` folder.
5. Pin the extension from the puzzle icon in the toolbar.

## How to use

### 1. Save your info once
Click the extension icon, fill in the fields under **My info**, and hit **Save info**. The next time you open it, everything is pre-filled.

### 2. Pick your resume once
In the Resumes box, click **Choose** on a slot and select your file. You can save up to five resumes, replace or remove them at any time, and select which one is **Active**. Only the active resume is attached.

### 3. Fill any job application
Open a job form → click the extension icon → hit **Start Filling**. That's it — fields are filled and your resume is attached.

Need only the resume attached? Use **Upload Resume**.

### 4. Build a role-specific resume
Click **Build Resume** in the toolbar. Choose a role/template, edit the live resume, add custom sections at the end, and use **Print / Save PDF**. Then choose the generated PDF in the existing resume box so it is attached automatically.

> **Tip:** Some forms are long. Click **Open in tab** or **Side panel** to keep the popup open while you work.

## Resume support

- Finds file inputs by label, `accept` type, surrounding text, Shadow DOM and iframes, and picks the most resume-like field.
- Falls back to common drag-and-drop upload zones when there's no visible file input.
- Picked once in the popup so the native file dialog never closes your popup; the extension re-creates the file securely when attaching it.
- Some highly custom upload widgets may still require a manual file pick — the popup tells you if it couldn't attach the file.
- **Clear saved info** resets your profile (including additional fields) but keeps your resumes. Use **Remove** next to a resume slot to delete that file.

## Privacy

Everything — your profile and resume — lives in `chrome.storage.local` inside your own browser. Nothing is uploaded, tracked or sent anywhere. No accounts, no analytics, no servers.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+F` | Fill the current page |
| `Alt+Shift+A` | Open the extension popup |

Change or remove them at `chrome://extensions/shortcuts`.

## Troubleshooting

- **Nothing gets filled?** Reload the job page and try again — some single-page apps render fields late.
- **Resume not attached?** Make sure a resume is saved, then try **Upload Resume**; if the site uses a custom upload widget, attach it manually.
- **Popup closes when I click elsewhere?** Chrome always closes popups on focus loss. Use **Open in tab** or **Side panel** instead — your typing is auto-saved either way.

## Contributing

Issues and pull requests are welcome. If a popular job board doesn't fill correctly, open an issue with the site name and which fields were missed.

## License

[MIT](LICENSE)
