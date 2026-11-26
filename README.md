# 🖥️ IT Helpdesk Department Inventory & Asset Custody System

> **Version 2.5.0 (Enterprise Edition)** — Complete IT Asset Tracking, Peripherals & Toners Management, Lifecycle Journey Audit Trails, Digital E-Signatures, QR Code Label Generator & Camera Scanner, Real-Time Webhook Alerts, and FastAPI/PostgreSQL Backend with JWT Authentication.

---

## 🌟 What's New in Version 2.5.0

### 1. 🔄 Complete Hardware Life Cycle & Custody History Tracker
* **End-to-End Asset Traceability:** Track the complete chronological journey of every Laptop, Desktop PC, Monitor, and Printer from initial procurement to retirement.
* **Full Chain of Custody:**
  * **Commissioned & Intake:** Intake date, initial condition, supplier, PO number, initial storage shelf.
  * **First Delivery & Handover:** Employee details (ID, name, department, desk location), handover date, issuing IT officer, custody voucher number (`CUST-YYYY-XXX`).
  * **Returned & Checked In:** Return date, returning employee, condition inspection (`Good`, `Needs Repair`, `Damaged`, `Lost`), receiving officer, offboarding clearance voucher (`CLR-YYYY-XXX`).
  * **Redelivered & Reassigned:** Chronological record of subsequent reassignments to new employees with new vouchers.
  * **Maintenance & Service:** Repair history and condition updates.
* **Interactive Life Cycle Modal:** Click the `<i data-lucide="git-commit"></i>` button on any device to open a vertical timeline detailing every custodian who held the equipment.
* **Printable Audit Trail Report:** 1-click printable report formatted for compliance and asset auditing.

### 2. 📱 QR Code Asset Sticker Generator & Camera Barcode Scanner
* **Printable QR Asset Sticker Labels:**
  * Click the `<i data-lucide="qr-code"></i>` button on any device row to generate a high-contrast physical asset sticker.
  * Features the Company IT Header, crisp QR code encoding the Asset Tag and Serial Number, bold Tag (`AST-YYYY-XXX`), Model Name, S/N, and IT Support contacts.
  * Formatted specifically for standard 3x2" or 2x1" thermal label printers (Dymo, Zebra, Brother) via print stylesheet.
* **Live Camera Barcode / QR Scanner:**
  * Click **"Scan QR / Barcode"** in the top header or next to the hardware search bar.
  * Uses your device's camera or webcam with a live viewfinder to scan physical equipment tags.
  * Also supports USB barcode wand readers and instant keyboard input.
  * **Quick Actions Upon Scan:** Instantly view specs, launch the device's lifecycle timeline, print a label, or start the assignment workflow with the scanned device pre-selected.

### 3. ✍️ Digital Handover & Clearance E-Signatures (HTML5 Canvas)
* **Touchscreen, Stylus & Mouse Support:**
  * **Equipment Assignment (Check-Out):** Embedded dual signature pads for the receiving employee and issuing IT officer.
  * **Offboarding Return (Check-In):** Dual signature pads for the departing employee and receiving clearance officer.
  * Includes "Clear" and "Digital Stamp" buttons for quick officer authorization.
* **Embedded on Printable Documents:**
  * The actual captured high-resolution digital signatures are embedded directly into:
    * The **IT Equipment Handover & Custody Acknowledgment Agreement** (`CUST-YYYY-XXX`).
    * The **IT Asset Clearance & Return Discharge Certificate** (`CLR-YYYY-XXX`).

### 4. 🔔 Real-Time Webhook Alerts (MS Teams, Slack, Discord)
* **Automated Dispatch:**
  * Low-stock warnings when printer toners or display cables drop below their minimum threshold.
  * Manufacturer warranty expiration alerts for hardware expiring in 30, 60, or 90 days.
  * Immediate dispatch on equipment handover and clearance.
* **Built-in Webhook Tester & Warranty Scanner:**
  * Configure webhook URLs in the **Backup & Export / Settings** tab.
  * Run on-demand warranty audits that scan all company hardware and generate an instant report.
  * Includes a FastAPI backend proxy (`/api/webhook/test`) to bypass browser CORS restrictions.

### 5. 🔐 Production Security & JWT Authentication
* **FastAPI Backend Upgrades (`backend/main.py`):**
  * **PBKDF2-HMAC-SHA256 Password Hashing:** Automatically upgrades legacy plain-text passwords to secure salted hashes upon first login.
  * **Cryptographic JWT Tokens:** Issues signed JSON Web Tokens (`HS256`) containing user roles and expiration timestamps.
  * Protected administrative endpoints and seamless client-side authorization headers (`Authorization: Bearer <token>`).

---

## 📌 Core System Modules

### 1. 💻 Hardware Assets Tracking
* **Supported Categories:** Laptops (Lenovo ThinkPad, Dell Latitude, Apple MacBook), Desktop PCs (Dell OptiPlex, HP EliteDesk), Printers (HP LaserJet, Canon imageCLASS, Brother), Monitors (Dell UltraSharp, LG), and Network Gear.
* **Tracked Attributes:** Asset Tag (`AST-YYYY-XXX`), Model Name, Brand, Hardware Serial Number (S/N), Status (`Available`, `Assigned`, `In Maintenance`, `Retired`), Physical Condition (`New`, `Good`, `Fair`, `Damaged`), Storage Location, and Dedicated Hardware Specs:
  * **Processor (CPU):** e.g., Intel Core i7-13700H, AMD Ryzen 7 7840U, Apple M2.
  * **Processor Cores:** e.g., 8-Core, 12-Core, 16-Core.
  * **RAM (Memory):** e.g., 8 GB, 16 GB, 32 GB, 64 GB, 128 GB.
  * **Hard Disk / Storage:** e.g., 256 GB SSD, 512 GB NVMe SSD, 1 TB SSD, 2 TB HDD.

### 2. 📦 Centralized "Stock & Quantities" Master View
* **Live Inventory Table:** Tracks exact quantities across hardware and consumables.
  * **In Stock:** Units ready in IT storage.
  * **In Use:** Units deployed with employees.
  * **Total Units Owned:** Total company asset count.
  * **Status Indicators:** Instant visual badges for `In Stock` (Healthy), `Low Stock` (Needs reorder), and `Out of Stock`.
* **Hardware Serial Numbers Explorer:** Click "View Serials" on any model to view all serial numbers, their current custodian, condition, and location.

### 3. 📥 Bulk Stock Intake & Excel/CSV Templates
* **Pre-formatted Spreadsheets:** Download template CSV files for Hardware Devices or Accessories & Toners. Fill data offline and re-import with live preview validation.
* **Multi-Serial Scanner/Paste:** Paste 1 to 50 serial numbers from barcode scanners or supplier packing slips.

### 4. 🔌 Accessories & Consumables Tracker
* **Mice & Keyboards:** Wired USB, Wireless RF 2.4GHz, Bluetooth Ergonomic.
* **Display & Video Cables:** HDMI to DisplayPort (1.8m, 3m), HDMI to HDMI (1m, 2m, 3m, 5m), USB-C 4K adapters.
* **Printer Toners & Drums:** HP 58A/58X, Canon 057, Brother TN-850.
* **Threshold Alerts:** Automatic alerts when stock drops below minimum quantities.

### 5. 📝 End-User Equipment Assignment Workflow
* Capture Employee details (ID, Name, Title, Department, Location, Email).
* Pick from Available devices and multi-select accessories with quantities.
* Capture digital signatures from employee and officer.
* Automatically update stock, create active custody record, and launch the printable agreement.

### 6. 🚪 Employee Offboarding & Itemized Return Clearance
* Structured checklist when an employee leaves the company:
  * Check off primary device and specify return condition.
  * Dynamically inspect each issued accessory and restock verified good items back to inventory.
  * Capture return signatures and generate the official **IT Asset Clearance & Discharge Certificate** (`CLR-YYYY-XXX`).

### 7. 👤 User Authentication & Role-Based Access Control (RBAC)
* **Default Admin Account:**
  * **Username:** `amr`
  * **Password:** `password123`
  * **Role:** `Admin` (Full system authority).
* **Technician Account:**
  * **Username:** `karim`
  * **Password:** `password123`
  * **Role:** `Technician` (Can assign, return, and edit hardware; cannot manage users).
* **Strict Admin Protection:** Only Administrators can create accounts or modify privileges.

---

## 🚀 How to Run the Project

### Option A: 1-Click Windows Launcher (Zero Setup)
1. Double-click **`run.bat`** (or open **`index.html`** in any web browser).
2. The system starts instantly in local mode with pre-loaded demo inventory.

### Option B: Docker Compose (3-Tier Stack with PostgreSQL)
```bash
# Build and run all containers
docker compose up -d --build

# View logs
docker compose logs -f
```
Open your browser at `http://localhost:8080`.
* **Database Volume:** Data is persisted in the `postgres_data` volume across restarts.

### Option C: Python Server
```bash
python server.py
```
Open your browser at `http://localhost:8080`.

---

## 📁 File Structure

```
helpdesk-inventory-system/
├── backend/
│   ├── Dockerfile          # FastAPI Python container
│   ├── requirements.txt    # FastAPI, uvicorn, psycopg2-binary
│   ├── main.py             # REST API, JWT Auth, Lifecycle, Webhook proxy
│   └── db.py               # PostgreSQL connection & auto-table migrations
├── Dockerfile              # Production NGINX Alpine container
├── docker-compose.yml      # Multi-container orchestration (DB + API + Nginx)
├── nginx.conf              # NGINX reverse proxy configuration
├── index.html              # Single-page application interface & modals
├── PROMPT.md               # Master specification prompt
├── README.md               # Complete system documentation
├── run.bat                 # 1-click Windows launcher
├── server.py               # Python HTTP server
├── css/
│   └── styles.css          # Responsive design, badge helpers & print styles
└── js/
    ├── data.js             # Realistic seed hardware, toners, and employee assignments
    ├── store.js            # Store manager (CRUD, JWT auth, Lifecycle, Webhooks)
    └── app.js              # UI controller, signature canvas, camera scanner
```
