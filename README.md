# 🖥️ IT Helpdesk Department Inventory & Asset Custody System

A production-ready, zero-dependency IT Asset & Peripheral Management System designed specifically for IT Helpdesk & Desktop Support departments.

---

## 📌 Key Capabilities

### 1. 💻 Hardware Assets Tracking
* **Supported Categories:** Laptops (ThinkPad, Dell Latitude, MacBook), Desktop PCs (Dell OptiPlex, HP EliteDesk), Printers (HP LaserJet, Canon imageCLASS, Brother), Monitors (Dell UltraSharp, LG), and Network Gear.
* **Tracked Attributes:** Asset Tag (`AST-2024-XXX`), Model Name, Brand, Hardware Serial Number (S/N), Status (`Available`, `Assigned`, `In Maintenance`, `Retired`), Physical Condition (`New`, `Good`, `Fair`, `Damaged`), Specs, and IT Storage Location.

### 2. 📦 Centralized "Stock & Quantities" Master Tab
* **Live Inventory Table:** Tracks exact quantities for every single item across hardware and consumables.
  * **In Stock (Available in IT Storage):** Ready for handover.
  * **In Use (Assigned to Employees):** Currently deployed across departments.
  * **Total Units Owned:** Total company asset quantity.
  * **Status Indicators:** Instant visual badges for `In Stock` (Healthy), `Low Stock` (Needs reorder), and `Out of Stock`.
* **Hardware Serial Numbers Explorer:** Click "View Serials" on any laptop/PC/printer model to view all individual serial numbers, their current custody status, condition, and which employee holds them.

### 3. 📥 Bulk Stock Intake & Excel Sheet Templates
* **Excel Sheet Template Download & Re-Upload (.csv):**
  * **Hardware Devices Template:** Download pre-formatted spreadsheet (`Category`, `Brand`, `Model`, `SerialNumber`, `Specs`, `Location`, `Supplier`, `PONumber`, `PurchaseDate`).
  * **Accessories & Toners Template:** Download pre-formatted spreadsheet (`Category`, `Name`, `Brand`, `Connectivity`, `QuantityAdded`, `MinThreshold`, `Location`, `UnitCost`).
  * Fill data offline using Microsoft Excel, WPS, or Google Sheets.
  * Re-upload into the system: Features an interactive Live Preview table with row count verification before committing to inventory stock.
* **Multi-Serial Scanner/Paste:** Paste 1 to 50 serial numbers from a barcode scanner or supplier shipping carton (one per line, comma, or space separated).
  * Automatically generates sequential asset tags (`AST-YYYY-XXX`) and checks for duplicates.
* **Bulk Accessories & Consumables Restock:**
  * Multi-entry restock table where you can input received shipment quantities for multiple cables, toners, mice, and keyboards in one single click.

### 4. 🔌 Peripherals, Cables & Consumables Inventory
* **Mice:** Wired Optical USB mice, Wireless RF 2.4GHz mice, Ergonomic Bluetooth mice.
* **Keyboards:** Standard Wired USB keyboards, Wireless RF keyboard & mouse combos, Backlit Bluetooth keyboards.
* **Display & Video Cables:**
  * HDMI to DisplayPort Active Cables (1.8m / 6ft, 3.0m / 10ft)
  * High-Speed HDMI to HDMI Cables (1.0m, 2.0m, 3.0m, 5.0m for conference rooms)
  * USB-C to HDMI 4K Display Adapters
* **Printer Toners & Drums:**
  * HP 58A & 58X High-Yield Toner cartridges (HP LaserJet Pro M404/M428)
  * Canon 057 Toner (imageCLASS MF445/MF455)
  * Brother TN-850 Toner
* **Stock Controls:** Real-time stock counts, minimum alert thresholds, low-stock warnings, and quick manual restock adjustments (`+` / `-`).

### 5. 📝 End-User Equipment Assignment Workflow (Check-out)
* **Employee Information Captured:**
  * Employee ID (Badge Number, e.g. `EMP-1082`)
  * Full Name
  * Job Position / Title
  * Department (Engineering, Finance, HR, Sales, Operations, Marketing, Legal, etc.)
  * Work Location / Desk (e.g. `HQ Floor 4 - Tech Lab Desk 12` or `Remote`)
  * Contact Email & Phone
* **Hardware Selection:**
  * Select from **Available in Stock** devices showing Model, Serial Number, and Asset Tag.
* **Accessories Allocation:**
  * Multi-select any combination of mice, keyboards, HDMI/DP cables of specified lengths, chargers, and toners.
  * Sets specific quantities for each accessory.
* **Automated Transaction:**
  * Deducts chosen accessory quantities directly from warehouse inventory.
  * Transitions device status from `Available` to `Assigned (In Use)`.
  * Logs the assignment into the immutable system audit trail.
  * Immediately launches the official **Equipment Handover Custody Receipt / Agreement**.

### 6. 🖨️ Official Printable Handover Custody Agreement
* Generates an official, formal voucher (e.g., `CUST-2026-001`) with:
  * Company IT Department Header & Reference Number
  * Employee Details Table
  * Primary Hardware Asset Table (Model, S/N, Condition, Specs)
  * Accessories Table (Item description, category, connector spec, quantity)
  * IT Acceptable Use & Responsibility Policy statement
  * Dual signature blocks for both the Employee and the IT Helpdesk Officer
* Formatted specifically for clean 1-click printing or saving to PDF via `window.print()`.

### 7. 🚪 Employee Offboarding & Itemized Return Clearance
* **Structured Exit Checklist:** When an employee departs or changes roles, click **"Return"** on their custody record:
  * **Primary Hardware Verification:** Toggle device received and record condition (`Good / Working`, `Needs Repair`, `Damaged / Broken`, `Lost / Missing`).
  * **Dynamic Accessories Checklist:** Dynamically populates every accessory originally issued to that employee.
  * **Item-by-Item Settlement:** Enter exact quantity returned, condition for each item, and toggle whether to restock it.
  * **Automatic Inventory Restocking:** Verified good items are automatically added back into warehouse inventory stock counts without manual re-entry.
* **Printable IT Clearance Certificate (`CLR-YYYY-XXX`):**
  * Generates an official **IT Asset Clearance & Offboarding Discharge Certificate**.
  * Shows complete settlement breakdown of all hardware, cables, and peripherals.
  * Officially stamped and digitally signed by the active IT Helpdesk Officer (`Amr`).
  * Ready for print or HR file inclusion to sign off on final employee payroll clearance.

### 8. 👤 User Authentication & Role-Based Access Control (RBAC)
* **Strict Administrator-Only User Management:**
  * **ONLY users with role `Admin`** can add, create, edit, or delete users and configure privileges.
  * Non-admin roles (Technicians and Viewers) are strictly prevented from viewing the Users tab or modifying account privileges.
* **Default Administrator:**
  * **Username:** `amr`
  * **Password:** `password123`
  * **Role:** `Admin` (Full system authority; protected from deletion).
* **Pre-configured Accounts:**
  * `karim` (Password: `password123` - Role: `Technician`)
  * `sara` (Password: `password123` - Role: `Viewer` / Auditor)
* **Customizing Privileges (Admin Only):**
  * Admins can create new user accounts and customize granular privileges:
    * `Can Assign Devices` & issue receiving vouchers
    * `Can Return Equipment` (Check-in & accessory restocking)
    * `Can Manage Hardware` (Add/Edit/Delete PCs, Laptops, Printers)
    * `Can Manage Accessories & Toners` (Stock adjustments)
    * `Can Manage Users & Roles` (Admin only)
    * `Can Export Reports & Backups`
* **Official Receiving Paper Identity Stamping:**
  * The user currently logged in who processes the device assignment is permanently bound to the custody record.
  * Their exact full name and title (e.g. `Amr (IT Administrator)`) is printed under **"Issued By (IT Helpdesk Officer)"** on the legal handover receipt and digital signature block.

### 9. 📱 Zero-Horizontal-Scroll Responsive Layout
* **100% Screen Visibility Without Scrolling Right:**
  * The top navigation bar wraps smoothly (`flex-wrap`) so **all 9 tabs are immediately visible** on the screen at all times without scrolling.
  * All metrics, cards, forms, and data tables fit comfortably within standard viewport widths.
  * High-density table columns with text wrapping prevent content from expanding beyond the visible browser area.

### 10. 📊 Analytics, Audit Log & Data Backups
* **Dashboard:** Metrics on total hardware, active assignments, in-stock hardware, low-stock consumable alerts, and device category distribution.
* **Audit Trail:** Chronological log of every checkout, check-in, stock adjustment, and asset edit.
* **Data Portability:**
  * Export all Hardware Assets to CSV (Excel).
  * Export all Custody & Assignment History to CSV (Excel).
  * 1-Click Full JSON Backup & JSON Restore.
  * Reset to Demo Defaults button for testing.

---

## 🚀 How to Run the Project

### Option A: Double-Click Launcher (Instant, Zero Setup)
1. Navigate to:
   ```
   C:\Users\Amr\.gemini\antigravity\scratch\helpdesk-inventory-system
   ```
2. Double-click **`run.bat`** (or open **`index.html`** in Chrome / Edge).
3. The system opens immediately with pre-loaded sample inventory and active employee assignments!

### Option B: Docker Compose (3-Tier Enterprise with PostgreSQL)
The application includes a production-grade 3-tier architecture:
* **Frontend:** Nginx reverse proxy & static asset delivery
* **Backend:** FastAPI REST API server
* **Database:** PostgreSQL 16 Alpine with **Persistent Named Volume** (`postgres_data`)

```bash
# Build and run the entire stack in the background
docker compose up -d --build

# View container logs
docker compose logs -f
```
Open your browser at `http://localhost:8080` (or `http://<VM_IP>:8080`).

> 🛡️ **Zero Data Loss Guarantee:** Because PostgreSQL stores its data in the persistent Docker volume `postgres_data`, you can update, rebuild, or restart the frontend containers at any time without losing any assets, tickets, or user data!

### Option C: Local Python Web Server (Optional)
If you have Python installed and prefer running through HTTP:
```bash
python server.py
```
Open your browser at `http://localhost:8080`.

---

## 📁 Project File Structure

```
helpdesk-inventory-system/
├── backend/
│   ├── Dockerfile          # FastAPI Python 3.11-alpine container
│   ├── requirements.txt    # FastAPI, uvicorn, psycopg2-binary
│   ├── main.py             # REST API endpoints & sync controller
│   └── db.py               # PostgreSQL connection & auto-table init
├── Dockerfile              # Production NGINX Alpine container configuration
├── docker-compose.yml      # Multi-container orchestration (PostgreSQL + FastAPI + Nginx)
├── nginx.conf              # NGINX configuration with /api/ reverse proxy
├── .dockerignore           # Docker build exclusion rules
├── index.html              # Main single-page application interface
├── PROMPT.md               # Master specification prompt
├── README.md               # Documentation & user manual
├── run.bat                 # 1-click Windows launcher
├── server.py               # Optional Python HTTP server
├── css/
│   └── styles.css          # Custom styles, badges, and print CSS for custody receipts
└── js/
    ├── data.js             # Realistic seed data (laptops, PCs, printers, toners, cables, employees)
    ├── store.js            # PostgreSQL API sync & LocalStorage fallback
    └── app.js              # UI controller, tab switching, and authentication
```

---

## 💡 Recommendation: Set as Active Workspace
To continue developing or adding features to this system, open this folder as your active workspace in Antigravity:
`C:\Users\Amr\.gemini\antigravity\scratch\helpdesk-inventory-system`
