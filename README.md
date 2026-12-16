<p align="center">
  <img src="frontend/public/logo.png" alt="Retail POS Logo" width="88" />
</p>

<h1 align="center">Retail POS — Billing & Inventory Desktop System</h1>

<p align="center">
  A fast, offline-ready desktop Point of Sale, A4 Tax Invoicing, and Inventory Management application built with <strong>Electron</strong>, <strong>React</strong>, <strong>Node.js / Express</strong>, and <strong>SQLite</strong>.
</p>

---

## Key Features

- **Fast Billing & A4 Tax Invoices**
  - Generate and print clean A4 Tax Invoices with automatic 5% VAT calculation.
  - Supports percentage or fixed discounts, multiple payment methods (Cash, Cheque, Card, Bank Transfer), and invoice voiding with automatic stock restoration.

- **Smart Search & Keyboard Navigation**
  - Instant product and customer autocomplete with full keyboard navigation for quick checkout.

- **Inventory & Stock Safeguards**
  - Real-time stock validation across multiple invoice rows to prevent overselling.
  - Track product stock levels, serial numbers, warranties, and stock addition history.

- **Daily & Monthly Sales Reports**
  - Interactive daily and monthly reports with expandable invoice details, quantities sold, and VAT summaries.

- **Automated Backups & OneDrive Sync**
  - Automatically exports yearly Excel workbooks (`customers-YYYY.xlsx`) and formatted PDF sales reports (`customers-YYYY.pdf`).
  - Supports dual-write syncing to a local **OneDrive** folder plus one-click SQLite database export and restore.

- **Secure Access**
  - Role-protected admin login with salted password hashing, JWT sessions, and **Remember Password** support.
