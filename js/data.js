/**
 * Helpdesk Inventory System - Default Seed Data
 * Provides realistic pre-populated data for quick testing and onboarding.
 */

const SEED_DEVICES = [
  {
    id: "DEV-1001",
    assetTag: "AST-2024-001",
    name: "ThinkPad T14s Gen 4",
    category: "Laptop",
    brand: "Lenovo",
    model: "ThinkPad T14s Gen 4",
    serialNumber: "PF49XK21",
    status: "Assigned",
    condition: "Good",
    specs: "Core i7-1365U, 16GB RAM, 512GB NVMe SSD, 14\" FHD",
    location: "HQ - 4th Floor",
    purchaseDate: "2024-02-15",
    warrantyUntil: "2027-02-15",
    assignedTo: {
      employeeId: "EMP-1082",
      name: "Ahmed Hassan",
      department: "Software Engineering",
      position: "Senior Full-Stack Engineer",
      location: "HQ Floor 4 - Tech Lab Desk 12"
    }
  },
  {
    id: "DEV-1002",
    assetTag: "AST-2024-002",
    name: "Latitude 5540",
    category: "Laptop",
    brand: "Dell",
    model: "Latitude 5540",
    serialNumber: "DL88941B",
    status: "Available",
    condition: "New",
    specs: "Core i5-1345U, 16GB RAM, 512GB SSD, 15.6\" FHD",
    location: "IT Storage Room A-3",
    purchaseDate: "2024-06-10",
    warrantyUntil: "2027-06-10",
    assignedTo: null
  },
  {
    id: "DEV-1003",
    assetTag: "AST-2024-003",
    name: "MacBook Pro 14\" M3",
    category: "Laptop",
    brand: "Apple",
    model: "MacBook Pro 14-inch (M3 Pro)",
    serialNumber: "C02G9941MD6R",
    status: "Assigned",
    condition: "New",
    specs: "Apple M3 Pro (11-core CPU, 14-core GPU), 18GB Unified Memory, 512GB SSD",
    location: "Marketing Hub - Desk 04",
    purchaseDate: "2024-03-20",
    warrantyUntil: "2026-03-20",
    assignedTo: {
      employeeId: "EMP-1045",
      name: "Sarah Jenkins",
      department: "Design & Marketing",
      position: "Lead UI/UX Designer",
      location: "HQ Floor 2 - Creative Studio"
    }
  },
  {
    id: "DEV-1004",
    assetTag: "AST-2024-004",
    name: "OptiPlex 7010 Micro Desktop",
    category: "Desktop PC",
    brand: "Dell",
    model: "OptiPlex 7010 Micro",
    serialNumber: "9KJ2LM3",
    status: "Assigned",
    condition: "Good",
    specs: "Core i5-13500T, 16GB DDR5, 256GB SSD, WiFi 6E",
    location: "Accounting Department",
    purchaseDate: "2023-11-05",
    warrantyUntil: "2026-11-05",
    assignedTo: {
      employeeId: "EMP-1019",
      name: "Mohamed Tarek",
      department: "Finance & Accounting",
      position: "Financial Controller",
      location: "HQ Floor 3 - Finance Bay A-08"
    }
  },
  {
    id: "DEV-1005",
    assetTag: "AST-2024-005",
    name: "EliteDesk 800 G9 Mini PC",
    category: "Desktop PC",
    brand: "HP",
    model: "EliteDesk 800 G9 Mini",
    serialNumber: "CZC342890P",
    status: "Available",
    condition: "Good",
    specs: "Core i7-13700, 32GB RAM, 1TB NVMe, Dual DisplayPort",
    location: "IT Storage Room A-3",
    purchaseDate: "2024-01-18",
    warrantyUntil: "2027-01-18",
    assignedTo: null
  },
  {
    id: "DEV-1006",
    assetTag: "AST-2024-006",
    name: "LaserJet Pro MFP 4101fdw",
    category: "Printer",
    brand: "HP",
    model: "LaserJet Pro MFP 4101fdw",
    serialNumber: "VNB3K71892",
    status: "Assigned",
    condition: "Good",
    specs: "Monochrome Multifunction, 42 ppm, Dual-band Wi-Fi, Ethernet, Duplex",
    location: "HQ Floor 3 - Central Print Station",
    purchaseDate: "2023-08-14",
    warrantyUntil: "2025-08-14",
    assignedTo: {
      employeeId: "DEPT-FIN",
      name: "Finance Department Print Station",
      department: "Finance & Accounting",
      position: "Shared Department Printer",
      location: "HQ Floor 3 - Central Copy Alcove"
    }
  },
  {
    id: "DEV-1007",
    assetTag: "AST-2024-007",
    name: "imageCLASS MF455dw",
    category: "Printer",
    brand: "Canon",
    model: "imageCLASS MF455dw",
    serialNumber: "KMG049182",
    status: "Available",
    condition: "New",
    specs: "B&W Laser All-in-One, 40 ppm, 5\" Color Touchscreen, Toner Canon 057",
    location: "IT Storage Room B-1",
    purchaseDate: "2024-05-12",
    warrantyUntil: "2027-05-12",
    assignedTo: null
  },
  {
    id: "DEV-1008",
    assetTag: "AST-2024-008",
    name: "Color LaserJet Enterprise M554dn",
    category: "Printer",
    brand: "HP",
    model: "Color LaserJet Enterprise M554dn",
    serialNumber: "JPBCK88310",
    status: "In Maintenance",
    condition: "Fair",
    specs: "Color Laser, 35 ppm, 1200x1200dpi, Toner HP 212A series",
    location: "IT Repair Bench #2",
    purchaseDate: "2022-10-01",
    warrantyUntil: "2025-10-01",
    assignedTo: null
  },
  {
    id: "DEV-1009",
    assetTag: "AST-2024-009",
    name: "ThinkPad E16 Gen 1",
    category: "Laptop",
    brand: "Lenovo",
    model: "ThinkPad E16 Gen 1",
    serialNumber: "PF309B74",
    status: "Available",
    condition: "Good",
    specs: "Ryzen 5 7530U, 16GB RAM, 512GB SSD, 16\" WUXGA",
    location: "IT Storage Shelf A-2",
    purchaseDate: "2024-04-05",
    warrantyUntil: "2027-04-05",
    assignedTo: null
  },
  {
    id: "DEV-1010",
    assetTag: "AST-2024-010",
    name: "UltraSharp 27\" 4K Monitor",
    category: "Monitor",
    brand: "Dell",
    model: "U2723QE 4K USB-C Hub",
    serialNumber: "CN-0V88NM-74445",
    status: "Assigned",
    condition: "Good",
    specs: "27\" 4K IPS Black, USB-C 90W Power Delivery, RJ45, DisplayPort, HDMI",
    location: "HQ Floor 4 - Tech Lab Desk 12",
    purchaseDate: "2024-02-15",
    warrantyUntil: "2027-02-15",
    assignedTo: {
      employeeId: "EMP-1082",
      name: "Ahmed Hassan",
      department: "Software Engineering",
      position: "Senior Full-Stack Engineer",
      location: "HQ Floor 4 - Tech Lab Desk 12"
    }
  }
];

const SEED_ACCESSORIES = [
  // Mice
  {
    id: "ACC-MOU-01",
    name: "Wired USB Optical Mouse",
    category: "Mouse",
    brand: "Dell",
    model: "MS116",
    connectivity: "Wired USB-A",
    stock: 24,
    minThreshold: 8,
    unitCost: 12.00,
    location: "Bin M-01",
    description: "Standard 1000 DPI optical wired mouse with cable"
  },
  {
    id: "ACC-MOU-02",
    name: "Wireless Optical Mouse (2.4GHz)",
    category: "Mouse",
    brand: "Logitech",
    model: "M185 Wireless",
    connectivity: "Wireless RF (Nano USB)",
    stock: 14,
    minThreshold: 5,
    unitCost: 18.50,
    location: "Bin M-02",
    description: "Compact wireless mouse with nano USB receiver & AA battery"
  },
  {
    id: "ACC-MOU-03",
    name: "Ergonomic Bluetooth/Wireless Mouse",
    category: "Mouse",
    brand: "Logitech",
    model: "MX Master 3S",
    connectivity: "Wireless / Bluetooth",
    stock: 4,
    minThreshold: 3,
    unitCost: 99.00,
    location: "High-Value Cabinet H-02",
    description: "Premium ergonomic mouse with quiet clicks and MagSpeed scroll wheel"
  },

  // Keyboards
  {
    id: "ACC-KEY-01",
    name: "Wired Standard USB Keyboard",
    category: "Keyboard",
    brand: "Dell",
    model: "KB216 US-English/Arabic",
    connectivity: "Wired USB-A",
    stock: 18,
    minThreshold: 6,
    unitCost: 16.00,
    location: "Bin K-01",
    description: "Full-sized chiclet wired multimedia keyboard"
  },
  {
    id: "ACC-KEY-02",
    name: "Wireless Keyboard & Mouse Combo",
    category: "Keyboard",
    brand: "Logitech",
    model: "MK270 Combo",
    connectivity: "Wireless RF (Single USB Dongle)",
    stock: 9,
    minThreshold: 4,
    unitCost: 32.00,
    location: "Shelf K-02",
    description: "Full-size wireless keyboard with 8 shortcut keys and optical mouse"
  },
  {
    id: "ACC-KEY-03",
    name: "Wireless Bluetooth Keyboard",
    category: "Keyboard",
    brand: "Logitech",
    model: "MX Keys S",
    connectivity: "Bluetooth / Bolt USB",
    stock: 3,
    minThreshold: 2,
    unitCost: 109.00,
    location: "High-Value Cabinet H-02",
    description: "Backlit low-profile smart illuminated wireless keyboard"
  },

  // Cables - Display & HDMI
  {
    id: "ACC-CAB-01",
    name: "HDMI to DisplayPort Cable (1.8m / 6ft)",
    category: "Cable",
    brand: "CableMatters",
    model: "HDMI to DP Active (1.8m)",
    connectivity: "HDMI Male to DisplayPort Male",
    stock: 12,
    minThreshold: 5,
    unitCost: 14.50,
    location: "Cable Rack C-01",
    description: "Unidirectional 4K@60Hz HDMI to DisplayPort video cable"
  },
  {
    id: "ACC-CAB-02",
    name: "HDMI to DisplayPort Cable (3.0m / 10ft)",
    category: "Cable",
    brand: "CableMatters",
    model: "HDMI to DP (3.0m)",
    connectivity: "HDMI Male to DisplayPort Male",
    stock: 6,
    minThreshold: 3,
    unitCost: 19.00,
    location: "Cable Rack C-01",
    description: "Long reach 3 meter HDMI to DisplayPort video cable"
  },
  {
    id: "ACC-CAB-03",
    name: "HDMI to HDMI Cable (1.0m / 3ft)",
    category: "Cable",
    brand: "AmazonBasics",
    model: "High-Speed HDMI 2.0 (1.0m)",
    connectivity: "HDMI Male to HDMI Male",
    stock: 15,
    minThreshold: 5,
    unitCost: 6.00,
    location: "Cable Rack C-02",
    description: "Short 1 meter HDMI cable ideal for desk monitor arms"
  },
  {
    id: "ACC-CAB-04",
    name: "HDMI to HDMI Cable (2.0m / 6.5ft)",
    category: "Cable",
    brand: "AmazonBasics",
    model: "High-Speed HDMI 2.0 (2.0m)",
    connectivity: "HDMI Male to HDMI Male",
    stock: 22,
    minThreshold: 8,
    unitCost: 8.50,
    location: "Cable Rack C-02",
    description: "Standard 2 meter HDMI 4K video cable for workstations"
  },
  {
    id: "ACC-CAB-05",
    name: "HDMI to HDMI Cable (3.0m / 10ft)",
    category: "Cable",
    brand: "AmazonBasics",
    model: "High-Speed HDMI 2.0 (3.0m)",
    connectivity: "HDMI Male to HDMI Male",
    stock: 8,
    minThreshold: 4,
    unitCost: 11.00,
    location: "Cable Rack C-02",
    description: "3 meter HDMI cable for conference rooms and executive offices"
  },
  {
    id: "ACC-CAB-06",
    name: "HDMI to HDMI Cable (5.0m / 16ft)",
    category: "Cable",
    brand: "UGREEN",
    model: "High-Speed HDMI 2.0 (5.0m)",
    connectivity: "HDMI Male to HDMI Male",
    stock: 2, // Low stock on purpose for testing alerts
    minThreshold: 4,
    unitCost: 16.50,
    location: "Cable Rack C-03",
    description: "Long 5 meter braided HDMI cable for meeting room projectors"
  },
  {
    id: "ACC-CAB-07",
    name: "USB-C to HDMI 4K Adapter (20cm)",
    category: "Adapter",
    brand: "Anker",
    model: "PowerExpand USB-C to HDMI",
    connectivity: "USB-C Male to HDMI Female",
    stock: 11,
    minThreshold: 4,
    unitCost: 17.00,
    location: "Bin A-04",
    description: "Thunderbolt/USB-C to HDMI adapter for modern laptops without built-in HDMI"
  },

  // Printer Toners
  {
    id: "ACC-TON-01",
    name: "HP 58A Black Original LaserJet Toner",
    category: "Toner",
    brand: "HP",
    model: "CF258A",
    connectivity: "HP LaserJet Pro M404, M428 Series",
    stock: 5,
    minThreshold: 2,
    unitCost: 115.00,
    location: "Toner Cabinet T-01",
    description: "Standard black toner cartridge (~3,000 pages yield)"
  },
  {
    id: "ACC-TON-02",
    name: "HP 58X High-Yield Black Toner",
    category: "Toner",
    brand: "HP",
    model: "CF258X",
    connectivity: "HP LaserJet Pro M404, M428 Series",
    stock: 1, // Low stock trigger
    minThreshold: 2,
    unitCost: 220.00,
    location: "Toner Cabinet T-01",
    description: "High capacity black toner cartridge (~10,000 pages yield)"
  },
  {
    id: "ACC-TON-03",
    name: "Canon 057 Standard Black Toner",
    category: "Toner",
    brand: "Canon",
    model: "Cartridge 057",
    connectivity: "Canon imageCLASS MF445dw, MF455dw",
    stock: 3,
    minThreshold: 2,
    unitCost: 105.00,
    location: "Toner Cabinet T-02",
    description: "Monochrome toner cartridge (~3,100 pages yield)"
  },
  {
    id: "ACC-TON-04",
    name: "Brother TN-850 High Yield Toner",
    category: "Toner",
    brand: "Brother",
    model: "TN-850",
    connectivity: "Brother HL-L6200DW, MFC-L5900DW",
    stock: 4,
    minThreshold: 2,
    unitCost: 110.00,
    location: "Toner Cabinet T-03",
    description: "High yield black toner cartridge (~8,000 pages yield)"
  },

  // Miscellaneous / Power
  {
    id: "ACC-MISC-01",
    name: "65W USB-C Laptop Power Charger",
    category: "Charger",
    brand: "Lenovo / Dell OEM",
    model: "Type-C 65W GaN",
    connectivity: "USB Type-C Power Delivery",
    stock: 10,
    minThreshold: 4,
    unitCost: 35.00,
    location: "Bin P-01",
    description: "Universal 65W USB-C charger compatible with ThinkPad, Dell, HP & MacBook"
  },
  {
    id: "ACC-MISC-02",
    name: "15.6\" Padded Laptop Bag / Backpack",
    category: "Accessory",
    brand: "Targus",
    model: "Classic Topload 15.6\"",
    connectivity: "N/A",
    stock: 7,
    minThreshold: 3,
    unitCost: 28.00,
    location: "Storage Shelf S-05",
    description: "Protective padded carrying case with shoulder strap"
  }
];

const SEED_ASSIGNMENTS = [
  {
    id: "ASG-2024-001",
    custodyNumber: "CUST-2024-001",
    dateAssigned: "2024-02-18",
    status: "Active",
    employee: {
      id: "EMP-1082",
      name: "Ahmed Hassan",
      position: "Senior Full-Stack Engineer",
      department: "Software Engineering",
      location: "HQ Floor 4 - Tech Lab Desk 12",
      email: "ahmed.hassan@company.com",
      phone: "+20 100 234 5678"
    },
    device: {
      id: "DEV-1001",
      assetTag: "AST-2024-001",
      name: "ThinkPad T14s Gen 4",
      category: "Laptop",
      serialNumber: "PF49XK21",
      condition: "Good"
    },
    accessories: [
      { id: "ACC-MOU-02", name: "Wireless Optical Mouse (2.4GHz)", quantity: 1 },
      { id: "ACC-KEY-01", name: "Wired Standard USB Keyboard", quantity: 1 },
      { id: "ACC-CAB-04", name: "HDMI to HDMI Cable (2.0m / 6.5ft)", quantity: 1 },
      { id: "ACC-MISC-01", name: "65W USB-C Laptop Power Charger", quantity: 1 }
    ],
    helpdeskOfficer: "Amr (IT Desktop Support Lead)",
    handoverNotes: "Standard workstation deployment for software engineering team. Includes monitor cable.",
    returnDate: null,
    returnCondition: null,
    returnNotes: null
  },
  {
    id: "ASG-2024-002",
    custodyNumber: "CUST-2024-002",
    dateAssigned: "2024-03-22",
    status: "Active",
    employee: {
      id: "EMP-1045",
      name: "Sarah Jenkins",
      position: "Lead UI/UX Designer",
      department: "Design & Marketing",
      location: "HQ Floor 2 - Creative Studio",
      email: "sarah.jenkins@company.com",
      phone: "+20 102 345 6789"
    },
    device: {
      id: "DEV-1003",
      assetTag: "AST-2024-003",
      name: "MacBook Pro 14\" M3",
      category: "Laptop",
      serialNumber: "C02G9941MD6R",
      condition: "New"
    },
    accessories: [
      { id: "ACC-MOU-03", name: "Ergonomic Bluetooth/Wireless Mouse", quantity: 1 },
      { id: "ACC-CAB-07", name: "USB-C to HDMI 4K Adapter (20cm)", quantity: 1 },
      { id: "ACC-CAB-04", name: "HDMI to HDMI Cable (2.0m / 6.5ft)", quantity: 1 },
      { id: "ACC-MISC-02", name: "15.6\" Padded Laptop Bag / Backpack", quantity: 1 }
    ],
    helpdeskOfficer: "Amr (IT Desktop Support Lead)",
    handoverNotes: "Provisioned for Creative Team. Employee signed custody form.",
    returnDate: null,
    returnCondition: null,
    returnNotes: null
  },
  {
    id: "ASG-2024-003",
    custodyNumber: "CUST-2024-003",
    dateAssigned: "2024-01-10",
    status: "Active",
    employee: {
      id: "EMP-1019",
      name: "Mohamed Tarek",
      position: "Financial Controller",
      department: "Finance & Accounting",
      location: "HQ Floor 3 - Finance Bay A-08",
      email: "mohamed.tarek@company.com",
      phone: "+20 111 889 2234"
    },
    device: {
      id: "DEV-1004",
      assetTag: "AST-2024-004",
      name: "OptiPlex 7010 Micro Desktop",
      category: "Desktop PC",
      serialNumber: "9KJ2LM3",
      condition: "Good"
    },
    accessories: [
      { id: "ACC-KEY-01", name: "Wired Standard USB Keyboard", quantity: 1 },
      { id: "ACC-MOU-01", name: "Wired USB Optical Mouse", quantity: 1 },
      { id: "ACC-CAB-01", name: "HDMI to DisplayPort Cable (1.8m / 6ft)", quantity: 1 }
    ],
    helpdeskOfficer: "Karim (IT Support Specialist)",
    handoverNotes: "Desktop assigned for accounting workstation.",
    returnDate: null,
    returnCondition: null,
    returnNotes: null
  }
];

const SEED_LOGS = [
  {
    id: "LOG-001",
    timestamp: "2024-01-10T09:30:00Z",
    type: "ASSIGNMENT",
    description: "Assigned OptiPlex 7010 Micro (9KJ2LM3) + 3 accessories to Mohamed Tarek (EMP-1019)",
    user: "Karim (IT Support)"
  },
  {
    id: "LOG-002",
    timestamp: "2024-02-18T11:15:00Z",
    type: "ASSIGNMENT",
    description: "Assigned ThinkPad T14s Gen 4 (PF49XK21) + 4 accessories to Ahmed Hassan (EMP-1082)",
    user: "Amr (IT Support Lead)"
  },
  {
    id: "LOG-003",
    timestamp: "2024-03-22T14:40:00Z",
    type: "ASSIGNMENT",
    description: "Assigned MacBook Pro 14\" M3 (C02G9941MD6R) to Sarah Jenkins (EMP-1045)",
    user: "Amr (IT Support Lead)"
  },
  {
    id: "LOG-004",
    timestamp: "2024-06-10T16:00:00Z",
    type: "STOCK_IN",
    description: "Received 5x HP 58A Toners and 10x 2.0m HDMI cables into inventory",
    user: "Amr (IT Support Lead)"
  }
];

const SEED_USERS = [
  {
    id: "USR-001",
    username: "amr",
    password: "password123",
    fullName: "Amr",
    title: "IT Administrator & Department Head",
    role: "Admin",
    email: "amr@company.com",
    privileges: {
      canAssign: true,
      canReturn: true,
      canManageDevices: true,
      canManageAccessories: true,
      canManageUsers: true,
      canExportData: true,
      canResetData: true
    },
    createdAt: "2024-01-01"
  },
  {
    id: "USR-002",
    username: "karim",
    password: "password123",
    fullName: "Karim Mostafa",
    title: "Desktop Support Specialist",
    role: "Technician",
    email: "karim.mostafa@company.com",
    privileges: {
      canAssign: true,
      canReturn: true,
      canManageDevices: true,
      canManageAccessories: true,
      canManageUsers: false,
      canExportData: true,
      canResetData: false
    },
    createdAt: "2024-02-15"
  },
  {
    id: "USR-003",
    username: "sara",
    password: "password123",
    fullName: "Sara Nabil",
    title: "Internal IT Auditor",
    role: "Viewer",
    email: "sara.nabil@company.com",
    privileges: {
      canAssign: false,
      canReturn: false,
      canManageDevices: false,
      canManageAccessories: false,
      canManageUsers: false,
      canExportData: true,
      canResetData: false
    },
    createdAt: "2024-03-01"
  }
];

