# Helpdesk IT Asset & Inventory Management System (Master Prompt)

Use this prompt to build, extend, or regenerate the **Helpdesk Department IT Inventory & Asset Custody Management System**.

---

```markdown
You are an expert IT Systems Architect and Full-Stack Developer. Build a comprehensive, production-ready, and user-friendly IT Helpdesk Inventory & Asset Management Web Application tailored specifically for an IT Helpdesk / Desktop Support department.

### Project Objective:
The IT Helpdesk department is responsible for managing, tracking, and allocating all company physical hardware, accessories, and consumables. The system must eliminate spreadsheet chaos, prevent hardware loss, maintain full accountability for company property, and provide a legally sound equipment handover custody record.

---

### Key Requirements & Modules:

1. Asset Management (Core Devices):
   - Categories: Laptops, Desktop PCs, Printers, Monitors, Tablets, Network Gear.
   - Fields per device:
     * Asset Tag (e.g. AST-1001)
     * Device Name & Model (e.g., Lenovo ThinkPad T14 Gen 4, Dell OptiPlex 7090, HP LaserJet Pro M404n)
     * Serial Number (Unique hardware S/N)
     * Category / Type
     * Status: Available (In Stock), Assigned (In Use), In Maintenance / Repair, Retired / Scrapped
     * Technical Specs (Processor, RAM, Storage, MAC address, IP address)
     * Purchase Date, Warranty Expiry Date, Supplier
     * Notes & Condition rating (New, Good, Fair, Damaged)

2. Accessories & Consumables Inventory (Stock Tracker):
   - Categories:
     * Keyboards: Wired USB, Wireless RF (2.4GHz), Bluetooth
     * Mice: Wired USB, Wireless Optical, Ergonomic
     * Display & Video Cables:
       - HDMI to DisplayPort (lengths: 1.8m, 3m)
       - HDMI to HDMI (lengths: 1m, 1.8m, 3m, 5m, 10m)
       - DisplayPort to DisplayPort
       - USB-C to HDMI / DisplayPort adapters
     * Printer Toners & Drums:
       - Brand/Model (e.g. HP 58A Black, Canon 057, Brother TN-2420, HP 206A CMYK)
       - Target Printer Models
     * Miscellaneous: USB-C Hubs, Laptop Bags, Laptop Power Bricks / Chargers, Headsets, Network Patch Cables (Cat6)
   - Stock features: Current Quantity on Hand, Minimum Alert Threshold, Reorder Warning, Location Shelf/Bin.

3. End-User Equipment Assignment Workflow (Check-out):
   - Interactive assignment modal/page requiring:
     * Employee Information:
       - Employee ID (Badge Number)
       - Full Name
       - Job Title / Position
       - Department (IT, Finance, HR, Sales, Operations, Marketing, Legal, etc.)
       - Work Location (Office Floor, Desk Number, Branch Office, or Remote/Home)
       - Contact Email / Phone
     * Device Selection:
       - Searchable selector of "Available" devices showing Model, Serial Number, and Asset Tag.
     * Accessories Selection:
       - Multi-select with quantities for accessories given to the user (e.g. 1x Wireless Mouse, 1x Wired Keyboard, 1x 2m HDMI Cable, 1x Laptop Charger).
     * Handover Details:
       - Assignment Date
       - Expected Return Date (optional)
       - Helpdesk Officer Name
       - Assignment Notes / Reason (e.g., New Hire Provisioning, Hardware Upgrade, Replacement for Damaged Unit).
   - Automation on Submit:
     * Device status automatically updates from "Available" to "Assigned (In Use)".
     * Accessory stock counts automatically decrement.
     * Creates an active custody record.
     * Generates a printable "IT Equipment Handover & Custody Acknowledgment Agreement".

4. Employee Offboarding & Itemized Return Clearance Workflow:
   - When an employee departs the company, initiate a structured item-by-item return checklist:
     * Check off whether primary hardware was returned and select condition (Good/Working, Needs Repair, Damaged, Lost).
     * Automatically populate a checklist of all accessories and cables issued to that specific employee during onboarding.
     * For each accessory: specify quantity returned, physical condition (Good, Damaged, Lost), and auto-restock checkbox.
     * Automatically restock verified good accessories back into inventory warehouse counts.
     * Automatically update device status (Available if Good, In Maintenance if Needs Repair, Retired if Damaged/Lost).
     * Generate an official printable "IT Asset Clearance & Offboarding Discharge Certificate" (CLR-YYYY-XXX) certifying full or partial property settlement with signatures.

5. Stock & Quantities Master Tab:
   - Dedicated inventory view compiling exact quantities across hardware models and consumables:
     * In Stock (Available in IT storage ready for issuance).
     * In Use (Currently deployed with employees).
     * Total Units Owned.
     * Status Level badges (Healthy In Stock, Low Stock Alert, Out of Stock).
   - "View Serials" modal for every hardware model listing all individual serial numbers, asset tags, status, condition, and current employee custody.

6. Bulk Stock Intake & Excel/CSV Templates:
   - Option 1: Multi-Serial Scanner / Paste (paste 1 to 50 serial numbers from barcode scanners or packing slips).
   - Option 2: Multi-Accessory restock table.
   - Option 3: Download pre-formatted Excel templates (.csv with UTF-8 BOM):
     * Hardware Devices Template (Category, Brand, Model, SerialNumber, Specs, Location, Supplier, PONumber, PurchaseDate).
     * Accessories & Toners Template (Category, Name, Brand, Connectivity, QuantityAdded, MinThreshold, Location, UnitCost).
   - Upload & re-import completed spreadsheets to append devices and restock consumables with live preview and validation.

7. User Authentication & Role-Based Access Control (RBAC):
   - Secure login system with default Administrator `amr` (Password: `password123`).
   - Strict Admin-Only Authority: ONLY users with role "Admin" are authorized to add, create, or delete users and assign or configure user privileges. Non-admin accounts (Technicians, Viewers) are strictly prevented from managing users or altering permissions.
   - The logged-in Helpdesk Officer's name and title is permanently stamped on all physical handover agreements and offboarding clearance certificates.

8. Zero-Horizontal-Scroll Responsive Layout:
   - The entire dashboard, navigation tabs, metrics, filters, and data tables must be 100% visible on standard screen resolutions without requiring the user to scroll to the right.
   - All 9 navigation tabs wrap cleanly so no tabs are hidden off-screen, table cells feature high-density data formatting with proper wrapping, and containers enforce strict zero-horizontal-overflow boundaries.

9. Formal Custody Handover Document (Printable Receipt / PDF):
   - Generates a formal, printable PDF/print view:
     * Company Name and IT Department Header.
     * Custody Handover Voucher Reference # (e.g. CUST-2026-XXXX).
     * Employee details (ID, Name, Title, Department, Location).
     * Detailed Asset table (Asset Tag, Device Model, Serial Number, Specs).
     * Attached accessories table with quantities.
     * IT Acceptable Use Policy clause acknowledging legal custody and care of equipment.
     * Signature and date blocks for both the Employee and the IT Custodian.

6. Dashboard & Analytics:
   - Summary cards: Total Hardware Assets, Active Assignments, Available in Stock, Under Repair.
   - Stock Alert Banner: Low-stock warning for toners and cables.
   - Recent Activities & Asset Distribution by Department.

7. Data Persistence & Export:
   - Zero-dependency local persistence (LocalStorage & IndexedDB).
   - Export all data to JSON (complete backup).
   - Import data from JSON (restore).
   - Export Devices to CSV (Excel compatible).
   - Export Assignments to CSV (Excel compatible).
   - Pre-loaded realistic sample data for instant demonstration.

8. User Interface:
   - Modern, clean, responsive UI with Tailwind CSS.
   - Intuitive navigation tabs (Dashboard, Assets, Accessories, Assign Device, Active Custody, Audit Log, Settings/Backup).
   - Fast filtering, real-time search, badge indicators, and confirmation dialogs.
```
