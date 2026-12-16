# Retail POS — Billing & Inventory Desktop System

A full-stack desktop Point of Sale (POS), Tax Invoicing, and Inventory Management application built with **Electron**, **React**, **Node.js / Express**, and **SQLite (WAL mode)**. Designed for fast retail billing, automated A4 tax invoice printing, inventory tracking, and zero-maintenance local + cloud-synced backups.

---

## Architecture

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Desktop Shell** | Electron (`main.js`, `preload.js`) | Native Windows/macOS windowing, embedded Express server lifecycle, persistent `userData` SQLite storage |
| **Frontend UI** | React + Vite (`frontend/`) | Responsive POS dashboard, keyboard-navigable billing form, A4 print layout, and interactive reports |
| **Backend API** | Node.js + Express (`backend/`) | REST API for auth, products, stock history, invoices, reports, and backups |
| **Database** | SQLite via `better-sqlite3` (WAL) | High-concurrency local relational storage with automatic schema initialization & demo seeding |
| **Reporting & Backups** | `pdfkit` & `xlsx` | Automated yearly Excel workbooks, formatted A4 PDF customer sales reports, and hot SQLite `.db` backups |

---

## Key Features

- **A4 Tax Invoice (5% VAT):** Clean printable A4 tax invoice template with automatic 5% VAT calculation, percentage or fixed discounts, payment method checkboxes, and invoice voiding with stock restoration.
- **Keyboard-Navigable Autocomplete:** Fast product and customer lookup with keyboard navigation for rapid checkout.
- **Multi-Row Stock Safeguard:** Real-time stock validation across multiple line items in the same invoice to prevent overselling, plus dedicated stock addition history tracking.
- **Daily & Monthly Expandable Reports:** Interactive sales breakdowns by day and month, including VAT totals, quantities sold, and invoice-level drill-downs.
- **Automated PDF, Excel & DB Backups:**
  - Dual-writes yearly Excel workbooks (`customers-YYYY.xlsx` with monthly tabs) and formatted PDF sales summaries (`customers-YYYY.pdf`) to local storage and an optional configured **OneDrive** sync folder.
  - Supports one-click hot SQLite `.db` export and restore.
- **Authentication & Remember Password:** Salted password hashing, JWT session tokens, and encrypted/remembered credentials support on the login screen.

---

## Demo Credentials & Seed Data

On first launch against a fresh database, the backend automatically seeds:
- **Admin Account:** `admin@pos.com` / `admin123`
- **Demo Business Profile:** `Apex Retail & Supplies LLC` (`TRN: 100000000000001`)
- **Sample Retail Inventory:** 8 pre-loaded hardware, stationery, and consumable items.

---

## Local Setup & Commands

### Prerequisites
- **Node.js** v20+ (v22 recommended)
- **npm** v10+

### 1. Install Dependencies
```bash
npm install
npm run install:all
```

### 2. Build the Frontend
```bash
npm run build
```

### 3. Run in Development / Web Mode
Start the backend (which also serves the built frontend from `frontend/dist` at `http://localhost:5000`):
```bash
npm start
```
Or run the Vite dev server separately inside `frontend/`:
```bash
npm --prefix frontend run dev
```

### 4. Run or Package the Electron Desktop App
```bash
# Run Electron in development mode (rebuilds native SQLite module for Electron)
npm run electron:dev

# Package Windows NSIS installer
npm run electron:build

# Package macOS DMG & ZIP
npm run electron:build:mac
```

---

## Project Structure

```text
retail-pos-billing-system/
├── main.js                  # Electron main process & embedded backend launcher
├── preload.js               # Electron IPC preload bridge
├── convert-icon.js          # Generates .ico app icon from PNG via Electron nativeImage
├── package.json             # Root scripts & electron-builder configuration
├── backend/
│   ├── server.js            # Express app & static frontend serving
│   ├── config/db.js         # SQLite WAL connection, schema & demo seeding
│   ├── controllers/         # Auth, products, invoices, and backup controllers
│   ├── routes/              # Express API route definitions
│   └── services/            # Automated Excel (xlsx) & PDF (pdfkit) backup generators
└── frontend/
    ├── public/              # App icons & logos
    └── src/
        ├── api/client.js    # Centralized Axios API client
        ├── components/      # Sidebar & shared UI components
        └── pages/           # Login, Dashboard, Invoice Entry, History, Products, Reports
```
