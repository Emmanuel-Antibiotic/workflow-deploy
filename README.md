# SoloFlow — Personal Productivity PWA

A clean, offline-capable personal productivity app for solopreneurs.  
No backend. No accounts. No costs. All data stored locally in your browser.

---

## Quick Start (local)

**Option A — VS Code Live Server**
1. Open the `soloflow` folder in VS Code
2. Install the **Live Server** extension
3. Right-click `index.html` → **Open with Live Server**
4. Opens at `http://127.0.0.1:5500`

**Option B — Python**
```bash
cd soloflow
python3 -m http.server 8080
# Open http://localhost:8080
```

**Option C — Node**
```bash
npx serve soloflow
```

> Note: Must run over HTTP (not `file://`) for the Service Worker to register.

---

## Deploy to Vercel

### Option A — Drag & Drop (fastest)
1. Go to [vercel.com](https://vercel.com) and sign in
2. Click **Add New → Project**
3. Click **"Deploy from your computer"** or use the drag-and-drop area
4. Drop the entire `soloflow/` folder
5. Click **Deploy** — live in ~30 seconds

### Option B — Via GitHub (recommended for updates)

**Step 1 — Push to GitHub**
```bash
cd soloflow
git init
git add .
git commit -m "Initial SoloFlow deployment"
# Create a new repo at github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/soloflow.git
git branch -M main
git push -u origin main
```

**Step 2 — Connect to Vercel**
1. Go to [vercel.com](https://vercel.com) → **Add New → Project**
2. Click **Import Git Repository** → select your `soloflow` repo
3. Framework preset: **Other**
4. Root directory: leave as default (`.`)
5. Build command: *(leave empty)*
6. Output directory: *(leave empty)*
7. Click **Deploy**

**Step 3 — Future updates**
```bash
git add .
git commit -m "Update"
git push
# Vercel auto-deploys on every push
```

---

## Install as App (PWA)

### Android (Chrome)
1. Open your Vercel URL in Chrome
2. Tap **⋮ menu** → **Add to Home Screen** or **Install App**
3. Tap **Install**

### iPhone / iPad (Safari only)
1. Open your Vercel URL in **Safari**
2. Tap the **Share** icon → **Add to Home Screen**
3. Tap **Add**

### Desktop — Windows / Mac / Chromebook (Chrome or Edge)
1. Open your Vercel URL
2. Click the **install icon** (⊕) in the address bar
3. Click **Install**
> The in-app install button (↓ icon in the topbar) also appears automatically.

---

## Customise Your Name & Currency

1. Open the app → click **Settings** in the sidebar
2. Update **Your Name**, **Email**, and **Currency Symbol**
3. Click **Save Profile**

---

## Project Structure

```
soloflow/
├── index.html          # App shell
├── styles.css          # Full design system (Inter font, dark/light)
├── app.js              # All logic — tasks, routing, storage
├── service-worker.js   # Offline PWA caching
├── manifest.json       # PWA config
├── vercel.json         # Vercel headers & rewrite rules
├── icons/              # PWA icons (72–512px)
└── README.md
```

---

## Data & Privacy

- All data lives **only in your browser** via `localStorage`
- Nothing is sent to any server
- To back up: open DevTools → Application → Local Storage → copy `sf_tasks`
- Clearing browser data will erase the app's data

---

## Tech Stack

| | |
|---|---|
| Language | HTML, CSS, Vanilla JS (no frameworks) |
| Font | Inter (Google Fonts) |
| Storage | localStorage (offline-first) |
| PWA | Web App Manifest + Service Worker |
| Deployment | Vercel (static) |

No build step. No npm install. No dependencies. Just open and run.
