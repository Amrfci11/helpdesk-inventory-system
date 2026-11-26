/**
 * Helpdesk Inventory System - Store & Persistence Manager
 * Handles LocalStorage CRUD, inventory stock mutations, audit logs, and CSV/JSON export.
 */

const Store = {
  KEYS: {
    DEVICES: "HD_INV_DEVICES_V1",
    ACCESSORIES: "HD_INV_ACCESSORIES_V1",
    ASSIGNMENTS: "HD_INV_ASSIGNMENTS_V1",
    LOGS: "HD_INV_LOGS_V1",
    USERS: "HD_INV_USERS_V1",
    CURRENT_USER: "HD_INV_CURRENT_USER_V1",
    TOKEN: "HD_INV_JWT_TOKEN_V1",
    WEBHOOKS: "HD_INV_WEBHOOKS_V1"
  },

  getToken() {
    return localStorage.getItem(this.KEYS.TOKEN) || "";
  },

  setToken(token) {
    if (token) {
      localStorage.setItem(this.KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(this.KEYS.TOKEN);
    }
  },

  getAuthHeaders() {
    const headers = { "Content-Type": "application/json" };
    const token = this.getToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  },

  async init() {
    if (!localStorage.getItem(this.KEYS.DEVICES)) {
      this.resetToDefaults();
    }
    if (!localStorage.getItem(this.KEYS.USERS)) {
      localStorage.setItem(this.KEYS.USERS, JSON.stringify(SEED_USERS));
    }
    // Clean up any legacy auto-login in localStorage to enforce login on open
    localStorage.removeItem(this.KEYS.CURRENT_USER);

    // Sync with PostgreSQL backend API if available
    await this.fetchFromBackend();
  },

  async fetchFromBackend() {
    try {
      const res = await fetch("/api/bootstrap", {
        headers: this.getAuthHeaders()
      });
      if (!res.ok) return;
      const data = await res.json();
      
      // If the PostgreSQL database is fresh and empty, seed it with initial data!
      if (!data.devices || data.devices.length === 0) {
        await this.syncToBackend();
        return;
      }

      if (Array.isArray(data.devices)) localStorage.setItem(this.KEYS.DEVICES, JSON.stringify(data.devices));
      if (Array.isArray(data.accessories)) localStorage.setItem(this.KEYS.ACCESSORIES, JSON.stringify(data.accessories));
      if (Array.isArray(data.assignments)) localStorage.setItem(this.KEYS.ASSIGNMENTS, JSON.stringify(data.assignments));
      if (Array.isArray(data.logs)) localStorage.setItem(this.KEYS.LOGS, JSON.stringify(data.logs));
      if (Array.isArray(data.users)) localStorage.setItem(this.KEYS.USERS, JSON.stringify(data.users));

      console.log("Connected to PostgreSQL backend: Data synchronized.");
    } catch (e) {
      console.warn("Backend API not reachable (running in offline/local mode):", e);
    }
  },

  async syncToBackend() {
    try {
      const payload = {
        devices: this.getDevices(),
        accessories: this.getAccessories(),
        assignments: this.getAssignments(),
        logs: this.getLogs(),
        users: this.getUsers()
      };
      await fetch("/api/sync", {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      console.log("Initial seed data synced to PostgreSQL database.");
    } catch (e) {
      console.warn("Failed to sync to backend:", e);
    }
  },

  async apiSync() {
    // Debounced or direct background sync
    try {
      const payload = {
        devices: this.getDevices(),
        accessories: this.getAccessories(),
        assignments: this.getAssignments(),
        logs: this.getLogs(),
        users: this.getUsers()
      };
      await fetch("/api/sync", {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify(payload)
      });
    } catch (e) {
      // Graceful offline fallback
    }
  },
    } catch (e) {
      // Graceful offline fallback
    }
  },

  resetToDefaults() {
    localStorage.setItem(this.KEYS.DEVICES, JSON.stringify(SEED_DEVICES));
    localStorage.setItem(this.KEYS.ACCESSORIES, JSON.stringify(SEED_ACCESSORIES));
    localStorage.setItem(this.KEYS.ASSIGNMENTS, JSON.stringify(SEED_ASSIGNMENTS));
    localStorage.setItem(this.KEYS.LOGS, JSON.stringify(SEED_LOGS));
    localStorage.setItem(this.KEYS.USERS, JSON.stringify(SEED_USERS));
    this.setCurrentUser(null);
  },

  // -------------------------------------------------------------
  // USERS & AUTHENTICATION
  // -------------------------------------------------------------
  getUsers() {
    try {
      return JSON.parse(localStorage.getItem(this.KEYS.USERS)) || SEED_USERS;
    } catch (e) {
      return SEED_USERS;
    }
  },

  getUserById(id) {
    return this.getUsers().find(u => u.id === id);
  },

  getUserByUsername(username) {
    if (!username) return null;
    return this.getUsers().find(u => u.username.toLowerCase() === username.trim().toLowerCase());
  },

  saveUsers(users) {
    localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
    this.apiSync();
  },

  assertAdmin() {
    const user = this.getCurrentUser();
    if (!user || user.role !== "Admin") {
      throw new Error("Access Denied: Only system Administrators can create users, edit accounts, or assign privileges.");
    }
  },

  createUser({ username, password, fullName, title = "IT Support", role = "Technician", email = "", privileges = {} }) {
    this.assertAdmin();
    const users = this.getUsers();
    const cleanUsername = username.trim().toLowerCase();

    if (!cleanUsername) throw new Error("Username is required.");
    if (users.some(u => u.username.toLowerCase() === cleanUsername)) {
      throw new Error(`Username '${cleanUsername}' already exists.`);
    }

    // Default privileges based on role
    const defaultPrivileges = {
      canAssign: role === "Admin" || role === "Technician",
      canReturn: role === "Admin" || role === "Technician",
      canManageDevices: role === "Admin" || role === "Technician",
      canManageAccessories: role === "Admin" || role === "Technician",
      canManageUsers: role === "Admin",
      canExportData: true,
      canResetData: role === "Admin"
    };

    const newUser = {
      id: "USR-" + String(Date.now()).slice(-5),
      username: cleanUsername,
      password: password || "password123",
      fullName: fullName.trim() || cleanUsername,
      title: title.trim(),
      role: role,
      email: email.trim(),
      privileges: { ...defaultPrivileges, ...privileges },
      createdAt: new Date().toISOString().split("T")[0]
    };

    users.push(newUser);
    this.saveUsers(users);
    this.logAction("USER_CREATED", `Admin created user '${newUser.username}' with role ${newUser.role}`, this.getCurrentUser()?.fullName || "Admin");
    return newUser;
  },

  updateUser(id, updateData) {
    this.assertAdmin();
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) throw new Error("User not found.");

    // Prevent changing amr's username or role from Admin
    if (users[index].username.toLowerCase() === "amr") {
      if (updateData.role && updateData.role !== "Admin") {
        throw new Error("The primary user 'amr' must always remain an Admin.");
      }
    }

    if (updateData.username) {
      const cleanUsername = updateData.username.trim().toLowerCase();
      const existing = users.find(u => u.id !== id && u.username.toLowerCase() === cleanUsername);
      if (existing) {
        throw new Error(`Username '${cleanUsername}' is already taken.`);
      }
      updateData.username = cleanUsername;
    }

    users[index] = {
      ...users[index],
      ...updateData,
      privileges: {
        ...users[index].privileges,
        ...(updateData.privileges || {})
      }
    };

    this.saveUsers(users);

    // If updating current logged in user, refresh session
    const current = this.getCurrentUser();
    if (current && current.id === id) {
      this.setCurrentUser(users[index]);
    }

    this.logAction("USER_UPDATED", `Updated user '${users[index].username}' (${users[index].fullName})`, this.getCurrentUser()?.fullName || "Admin");
    return users[index];
  },

  deleteUser(id) {
    this.assertAdmin();
    const users = this.getUsers();
    const target = users.find(u => u.id === id);
    if (!target) return;

    if (target.username.toLowerCase() === "amr") {
      throw new Error("Cannot delete primary Administrator 'amr'.");
    }

    const current = this.getCurrentUser();
    if (current && current.id === id) {
      throw new Error("You cannot delete your own currently logged-in account.");
    }

    const filtered = users.filter(u => u.id !== id);
    this.saveUsers(filtered);
    this.logAction("USER_DELETED", `Deleted user '${target.username}' (${target.fullName})`, current?.fullName || "Admin");
  },

  async login(username, password) {
    const cleanUsername = (username || "").trim().toLowerCase();

    // 1. Attempt secure JWT Login via PostgreSQL API if backend is online
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: cleanUsername, password: password })
      });
      if (res.ok) {
        const authData = await res.json();
        if (authData.token) {
          this.setToken(authData.token);
        }
        if (authData.user) {
          this.setCurrentUser(authData.user);
          this.logAction("USER_LOGIN", `User '${authData.user.username}' (${authData.user.fullName}) authenticated with JWT token`, authData.user.fullName);
          return authData.user;
        }
      } else if (res.status === 401) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.detail || "Invalid credentials.");
      }
    } catch (e) {
      if (e.message && e.message.includes("Invalid")) {
        throw e;
      }
      // If backend network error, fall back to offline/local user storage
    }

    // 2. Standalone offline fallback
    const user = this.getUserByUsername(cleanUsername);

    if (!user) {
      throw new Error("Invalid username. User does not exist.");
    }
    if (user.password && user.password !== password) {
      throw new Error("Invalid password. Please try again.");
    }

    this.setCurrentUser(user);
    this.logAction("USER_LOGIN", `User '${user.username}' (${user.fullName}) logged in (Local/Offline mode)`, user.fullName);
    return user;
  },

  logout() {
    const user = this.getCurrentUser();
    if (user) {
      this.logAction("USER_LOGOUT", `User '${user.username}' logged out`, user.fullName);
    }
    this.setToken(null);
    sessionStorage.removeItem(this.KEYS.CURRENT_USER);
    localStorage.removeItem(this.KEYS.CURRENT_USER);
  },

  getCurrentUser() {
    try {
      const sessionStored = sessionStorage.getItem(this.KEYS.CURRENT_USER);
      if (sessionStored) return JSON.parse(sessionStored);
      return null;
    } catch (e) {
      return null;
    }
  },

  setCurrentUser(user) {
    if (!user) {
      sessionStorage.removeItem(this.KEYS.CURRENT_USER);
      localStorage.removeItem(this.KEYS.CURRENT_USER);
    } else {
      sessionStorage.setItem(this.KEYS.CURRENT_USER, JSON.stringify(user));
    }
  },

  hasPrivilege(privilegeKey) {
    const user = this.getCurrentUser();
    if (!user) return false;
    // Strictly ONLY Administrator accounts can ever manage users or assign privileges
    if (privilegeKey === "canManageUsers") {
      return user.role === "Admin";
    }
    if (user.role === "Admin") return true;
    return !!(user.privileges && user.privileges[privilegeKey]);
  },

  // -------------------------------------------------------------
  // DEVICES
  // -------------------------------------------------------------
  getDevices() {
    try {
      return JSON.parse(localStorage.getItem(this.KEYS.DEVICES)) || [];
    } catch (e) {
      return [];
    }
  },

  getDeviceById(id) {
    return this.getDevices().find(d => d.id === id);
  },

  getAvailableDevices() {
    return this.getDevices().filter(d => d.status === "Available");
  },

  saveDevices(devices) {
    localStorage.setItem(this.KEYS.DEVICES, JSON.stringify(devices));
    this.apiSync();
  },

  /**
   * Device Life Cycle & Custody Timeline:
   * Returns a complete chronological timeline for a device, detailing every handover,
   * return, condition inspection, and redelivery.
   */
  getDeviceLifecycle(deviceId) {
    const device = this.getDeviceById(deviceId);
    if (!device) return [];

    let events = Array.isArray(device.lifecycle) ? [...device.lifecycle] : [];

    // 1. Initial Commissioning / Intake Event
    const hasIntake = events.some(e => e.type === "COMMISSIONED");
    if (!hasIntake) {
      events.push({
        id: `EVT-COMM-${device.id}`,
        type: "COMMISSIONED",
        date: device.purchaseDate || "2024-01-15",
        title: "Device Commissioned & Intake to Inventory",
        details: `Initial commissioning of ${device.name} [S/N: ${device.serialNumber}] in '${device.condition || "New"}' condition. Initial location: ${device.location || "IT Storage"}.`,
        condition: device.condition || "New",
        officer: "IT Procurement / Logistics",
        badgeColor: "emerald"
      });
    }

    // 2. Synthesize assignments (past & active)
    const assignments = this.getAssignments().filter(a => a.device && (a.device.id === deviceId || a.deviceId === deviceId));
    assignments.sort((a, b) => new Date(a.dateAssigned || a.date) - new Date(b.dateAssigned || b.date));

    let deliveryCount = 0;
    for (const asg of assignments) {
      deliveryCount++;
      const isRedelivery = deliveryCount > 1;
      const assignEvtId = `EVT-ASG-${asg.id}`;
      if (!events.some(e => e.id === assignEvtId || (e.voucherNumber && e.voucherNumber === (asg.custodyNumber || asg.assignmentNumber)))) {
        events.push({
          id: assignEvtId,
          type: isRedelivery ? "REDELIVERED" : "DELIVERED",
          date: asg.dateAssigned || asg.date,
          title: isRedelivery ? "Equipment Redelivered & Reassigned" : "Equipment Delivered & Custody Assigned",
          details: `Custody granted to ${asg.employee?.name || asg.employeeName} (${asg.employee?.id || asg.employeeId} - ${asg.employee?.department || asg.department}). Work Location: ${asg.employee?.location || asg.workLocation || "HQ"}.`,
          employee: asg.employee || { name: asg.employeeName, id: asg.employeeId, department: asg.department },
          officer: asg.helpdeskOfficer || asg.officerFullName || "IT Support Specialist",
          voucherNumber: asg.custodyNumber || asg.assignmentNumber || asg.id,
          badgeColor: isRedelivery ? "purple" : "sky",
          signatures: asg.signatures || null
        });
      }

      // Check for return event
      if (asg.status === "Returned" || asg.returnDate) {
        const retEvtId = `EVT-RET-${asg.id}`;
        if (!events.some(e => e.id === retEvtId)) {
          const retCond = asg.returnCondition || (asg.clearanceDetails && asg.clearanceDetails.primaryDeviceCondition) || "Good";
          const retOfficer = (asg.clearanceDetails && asg.clearanceDetails.receivingOfficer) || asg.helpdeskOfficer || "IT Support";
          const retVoucher = (asg.clearanceDetails && asg.clearanceDetails.clearanceVoucherNumber) || `CLR-RET-${asg.id}`;
          events.push({
            id: retEvtId,
            type: "RETURNED",
            date: asg.returnDate || asg.clearanceDetails?.returnDate || asg.date,
            title: "Equipment Returned & Offboarding Clearance",
            details: `Returned by ${asg.employee?.name || asg.employeeName}. Condition upon return: '${retCond}'. Restocked to IT custody. Notes: ${asg.returnNotes || asg.clearanceDetails?.notes || "Normal return"}.`,
            employee: asg.employee || { name: asg.employeeName, id: asg.employeeId },
            officer: retOfficer,
            condition: retCond,
            voucherNumber: retVoucher,
            badgeColor: "indigo"
          });
        }
      }
    }

    // Sort chronologically ascending
    events.sort((a, b) => new Date(a.date) - new Date(b.date));
    return events;
  },

  addDeviceLifecycleEvent(deviceId, eventData) {
    const devices = this.getDevices();
    const dev = devices.find(d => d.id === deviceId);
    if (!dev) return;
    if (!Array.isArray(dev.lifecycle)) dev.lifecycle = [];
    const newEvent = {
      id: `EVT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      date: new Date().toISOString().split("T")[0],
      ...eventData
    };
    dev.lifecycle.push(newEvent);
    this.saveDevices(devices);
    return newEvent;
  },

  addDevice(deviceData) {
    const devices = this.getDevices();
    const newId = "DEV-" + (1000 + devices.length + 1);
    const initialCondition = deviceData.condition || "New";
    const initialPurchaseDate = deviceData.purchaseDate || new Date().toISOString().split("T")[0];
    const initialSerial = (deviceData.serialNumber || "").trim().toUpperCase();

    const newDevice = {
      id: newId,
      assetTag: deviceData.assetTag || `AST-${new Date().getFullYear()}-${String(devices.length + 1).padStart(3, "0")}`,
      name: deviceData.name,
      category: deviceData.category || "Laptop",
      brand: deviceData.brand || "",
      model: deviceData.model || deviceData.name,
      serialNumber: initialSerial,
      status: deviceData.status || "Available",
      condition: initialCondition,
      specs: deviceData.specs || "",
      processor: deviceData.processor || "",
      cores: deviceData.cores || "",
      ram: deviceData.ram || "",
      hardDisk: deviceData.hardDisk || "",
      location: deviceData.location || "IT Storage",
      purchaseDate: initialPurchaseDate,
      warrantyUntil: deviceData.warrantyUntil || "",
      assignedTo: null,
      lifecycle: [
        {
          id: `EVT-INIT-${newId}`,
          type: "COMMISSIONED",
          date: initialPurchaseDate,
          title: "Device Commissioned & Intake to Inventory",
          details: `Commissioned into department inventory in '${initialCondition}' condition at ${deviceData.location || "IT Storage"}.`,
          condition: initialCondition,
          officer: this.getCurrentUser()?.fullName || "IT Admin",
          badgeColor: "emerald"
        }
      ]
    };

    // Check duplicate serial number
    if (devices.some(d => d.serialNumber.toLowerCase() === newDevice.serialNumber.toLowerCase())) {
      throw new Error(`Device with Serial Number '${newDevice.serialNumber}' already exists!`);
    }

    devices.unshift(newDevice);
    this.saveDevices(devices);
    this.logAction("DEVICE_ADDED", `Added new device: ${newDevice.name} [S/N: ${newDevice.serialNumber}]`, "IT Admin");
    return newDevice;
  },

  /**
   * Bulk Hardware Intake: Add multiple units of the same model with a list of serial numbers.
   */
  addBulkDevices({
    category,
    brand,
    model,
    specs = "",
    processor = "",
    cores = "",
    ram = "",
    hardDisk = "",
    location = "IT Storage",
    purchaseDate = new Date().toISOString().split("T")[0],
    warrantyUntil = "",
    condition = "New",
    poNumber = "",
    supplier = "",
    serialNumbers = []
  }) {
    if (!category || !brand || !model) {
      throw new Error("Category, Brand, and Model are required.");
    }

    // Clean and uppercase serial numbers
    const cleanSerials = serialNumbers
      .map(s => (s || "").trim().toUpperCase())
      .filter(s => s.length > 0);

    if (cleanSerials.length === 0) {
      throw new Error("Please provide at least one valid serial number.");
    }

    // Check duplicate serials inside batch
    const seen = new Set();
    for (const sn of cleanSerials) {
      if (seen.has(sn)) {
        throw new Error(`Duplicate serial number '${sn}' found in this bulk intake batch.`);
      }
      seen.add(sn);
    }

    // Check duplicates against database
    const devices = this.getDevices();
    for (const sn of cleanSerials) {
      if (devices.some(d => d.serialNumber.toLowerCase() === sn.toLowerCase())) {
        throw new Error(`Device with Serial Number '${sn}' already exists in inventory!`);
      }
    }

    const createdDevices = [];
    let currentCount = devices.length;
    const year = new Date().getFullYear();

    for (let i = 0; i < cleanSerials.length; i++) {
      currentCount++;
      const sn = cleanSerials[i];
      const newDev = {
        id: "DEV-" + (1000 + currentCount),
        assetTag: `AST-${year}-${String(currentCount).padStart(3, "0")}`,
        name: `${brand} ${model}`,
        category: category,
        brand: brand,
        model: model,
        serialNumber: sn,
        status: "Available",
        condition: condition,
        specs: specs,
        processor: processor || "",
        cores: cores || "",
        ram: ram || "",
        hardDisk: hardDisk || "",
        location: location,
        purchaseDate: purchaseDate,
        warrantyUntil: warrantyUntil,
        poNumber: poNumber,
        supplier: supplier,
        assignedTo: null
      };
      createdDevices.push(newDev);
      devices.unshift(newDev);
    }

    this.saveDevices(devices);
    const currentUser = this.getCurrentUser();
    this.logAction(
      "BULK_DEVICE_INTAKE",
      `Bulk Intake: Received ${cleanSerials.length}x ${brand} ${model} [S/Ns: ${cleanSerials.slice(0, 3).join(", ")}${cleanSerials.length > 3 ? ` +${cleanSerials.length - 3} more` : ""}] (PO: ${poNumber || 'N/A'})`,
      currentUser ? currentUser.fullName : "IT Admin"
    );

    return createdDevices;
  },

  updateDevice(id, updateData) {
    const devices = this.getDevices();
    const index = devices.findIndex(d => d.id === id);
    if (index === -1) throw new Error("Device not found");

    // Check serial collision
    if (updateData.serialNumber) {
      const existing = devices.find(d => d.id !== id && d.serialNumber.toLowerCase() === updateData.serialNumber.trim().toLowerCase());
      if (existing) {
        throw new Error(`Another device already uses Serial Number '${updateData.serialNumber}'`);
      }
    }

    devices[index] = { ...devices[index], ...updateData };
    this.saveDevices(devices);
    this.logAction("DEVICE_UPDATED", `Updated device: ${devices[index].name} [${devices[index].serialNumber}]`, "IT Admin");
    return devices[index];
  },

  deleteDevice(id) {
    let devices = this.getDevices();
    const target = devices.find(d => d.id === id);
    if (!target) return;
    if (target.status === "Assigned") {
      throw new Error("Cannot delete an assigned device. Return the asset first.");
    }
    devices = devices.filter(d => d.id !== id);
    this.saveDevices(devices);
    this.logAction("DEVICE_DELETED", `Deleted device ${target.name} [S/N: ${target.serialNumber}]`, "IT Admin");
  },

  // -------------------------------------------------------------
  // ACCESSORIES & CONSUMABLES
  // -------------------------------------------------------------
  getAccessories() {
    try {
      return JSON.parse(localStorage.getItem(this.KEYS.ACCESSORIES)) || [];
    } catch (e) {
      return [];
    }
  },

  getAccessoryById(id) {
    return this.getAccessories().find(a => a.id === id);
  },

  saveAccessories(accessories) {
    localStorage.setItem(this.KEYS.ACCESSORIES, JSON.stringify(accessories));
    this.apiSync();
  },

  addAccessory(data) {
    const accessories = this.getAccessories();
    const newId = "ACC-" + String(Date.now()).slice(-6);
    const newAcc = {
      id: newId,
      name: data.name,
      category: data.category || "Cable",
      brand: data.brand || "",
      model: data.model || "",
      connectivity: data.connectivity || "",
      stock: parseInt(data.stock, 10) || 0,
      minThreshold: parseInt(data.minThreshold, 10) || 3,
      unitCost: parseFloat(data.unitCost) || 0,
      location: data.location || "IT Storage",
      description: data.description || ""
    };
    accessories.push(newAcc);
    this.saveAccessories(accessories);
    this.logAction("ACCESSORY_ADDED", `Added accessory: ${newAcc.name} (Qty: ${newAcc.stock})`, "IT Admin");
    return newAcc;
  },

  updateAccessory(id, updateData) {
    const accessories = this.getAccessories();
    const index = accessories.findIndex(a => a.id === id);
    if (index === -1) throw new Error("Accessory not found");

    accessories[index] = {
      ...accessories[index],
      ...updateData,
      stock: parseInt(updateData.stock !== undefined ? updateData.stock : accessories[index].stock, 10),
      minThreshold: parseInt(updateData.minThreshold !== undefined ? updateData.minThreshold : accessories[index].minThreshold, 10)
    };
    this.saveAccessories(accessories);
    return accessories[index];
  },

  adjustStock(id, quantityDelta, reason = "Manual Stock Adjustment") {
    const accessories = this.getAccessories();
    const item = accessories.find(a => a.id === id);
    if (!item) throw new Error("Item not found");

    const newStock = item.stock + quantityDelta;
    if (newStock < 0) {
      throw new Error(`Insufficient stock for ${item.name}. Available: ${item.stock}, Requested reduction: ${Math.abs(quantityDelta)}`);
    }

    item.stock = newStock;
    this.saveAccessories(accessories);
    this.logAction("STOCK_ADJUSTMENT", `${reason}: ${item.name} (${quantityDelta > 0 ? "+" : ""}${quantityDelta}). New Stock: ${item.stock}`, "IT Helpdesk");
    return item;
  },

  /**
   * Bulk Accessory / Consumables Restock: Update quantities for multiple items in one go
   */
  bulkRestockAccessories(updates = [], meta = {}) {
    const accessories = this.getAccessories();
    let totalAdded = 0;
    const itemSummaries = [];

    for (const update of updates) {
      const qty = parseInt(update.quantityAdded, 10) || 0;
      if (qty <= 0) continue;
      const acc = accessories.find(a => a.id === update.id);
      if (acc) {
        acc.stock += qty;
        totalAdded += qty;
        itemSummaries.push(`${qty}x ${acc.name}`);
      }
    }

    if (totalAdded === 0) {
      throw new Error("Please enter at least one positive quantity to restock.");
    }

    this.saveAccessories(accessories);
    const currentUser = this.getCurrentUser();
    const poText = meta.poNumber ? ` (PO/Ref: ${meta.poNumber})` : "";
    this.logAction(
      "BULK_ACCESSORY_RESTOCK",
      `Bulk Stock In: Received ${totalAdded} accessory units [${itemSummaries.slice(0, 3).join(", ")}${itemSummaries.length > 3 ? ` +${itemSummaries.length - 3} more` : ""}]${poText}`,
      currentUser ? currentUser.fullName : "IT Admin"
    );

    return accessories;
  },

  /**
   * Master Stock Aggregator: Groups hardware by model and compiles full inventory quantities
   */
  getStockMasterSummary() {
    const devices = this.getDevices();
    const accessories = this.getAccessories();

    // 1. Group Hardware by Brand + Model + Category
    const hardwareMap = {};
    for (const d of devices) {
      const key = `${d.category}:::${d.brand}:::${d.model}`;
      if (!hardwareMap[key]) {
        hardwareMap[key] = {
          id: `HW-${d.category}-${d.brand}-${d.model}`.replace(/\s+/g, "-"),
          type: "Hardware",
          category: d.category,
          brand: d.brand,
          model: d.model,
          name: d.name || `${d.brand} ${d.model}`,
          specs: d.specs || "",
          location: d.location || "IT Storage",
          total: 0,
          inStock: 0,
          inUse: 0,
          inMaintenance: 0,
          minThreshold: 2, // warning if less than 2 units in stock
          items: []
        };
      }
      hardwareMap[key].total++;
      if (d.status === "Available") hardwareMap[key].inStock++;
      else if (d.status === "Assigned") hardwareMap[key].inUse++;
      else if (d.status === "In Maintenance") hardwareMap[key].inMaintenance++;

      hardwareMap[key].items.push({
        id: d.id,
        serialNumber: d.serialNumber,
        assetTag: d.assetTag,
        status: d.status,
        condition: d.condition,
        assignedTo: d.assignedTo
      });
    }

    const hardwareItems = Object.values(hardwareMap).map(h => ({
      ...h,
      statusLevel: h.inStock === 0 ? "OUT_OF_STOCK" : (h.inStock <= h.minThreshold ? "LOW_STOCK" : "HEALTHY")
    }));

    // 2. Accessories & Consumables
    const accessoryItems = accessories.map(a => ({
      type: "Consumable",
      id: a.id,
      category: a.category,
      brand: a.brand,
      model: a.model,
      name: a.name,
      specs: a.connectivity || a.description || "",
      location: a.location || "IT Storage",
      inStock: a.stock,
      inUse: 0,
      total: a.stock,
      minThreshold: a.minThreshold,
      statusLevel: a.stock === 0 ? "OUT_OF_STOCK" : (a.stock <= a.minThreshold ? "LOW_STOCK" : "HEALTHY"),
      unitCost: a.unitCost || 0
    }));

    return {
      hardware: hardwareItems,
      accessories: accessoryItems,
      all: [...hardwareItems, ...accessoryItems]
    };
  },

  // -------------------------------------------------------------
  // ASSIGNMENTS (CHECK-OUT & CUSTODY)
  // -------------------------------------------------------------
  getAssignments() {
    try {
      return JSON.parse(localStorage.getItem(this.KEYS.ASSIGNMENTS)) || [];
    } catch (e) {
      return [];
    }
  },

  getAssignmentById(id) {
    return this.getAssignments().find(a => a.id === id);
  },

  saveAssignments(assignments) {
    localStorage.setItem(this.KEYS.ASSIGNMENTS, JSON.stringify(assignments));
    this.apiSync();
  },

  /**
   * Main assignment transaction:
   * 1. Validates device availability
   * 2. Deducts selected accessory quantities from stock
   * 3. Changes device status to 'Assigned' and sets assignedTo
   * 4. Creates and stores assignment voucher record with signatures and lifecycle tracking
   */
  createAssignment({
    employee,
    deviceId,
    selectedAccessories = [],
    helpdeskOfficer = "IT Helpdesk Officer",
    handoverNotes = "",
    dateAssigned = new Date().toISOString().split("T")[0],
    signatures = {}
  }) {
    const devices = this.getDevices();
    const deviceIndex = devices.findIndex(d => d.id === deviceId);
    if (deviceIndex === -1) throw new Error("Selected device not found.");
    const device = devices[deviceIndex];

    if (device.status !== "Available") {
      throw new Error(`Device '${device.name}' (S/N: ${device.serialNumber}) is currently ${device.status} and cannot be assigned.`);
    }

    // Check accessories stock availability first
    const accessories = this.getAccessories();
    const verifiedAccessories = [];

    for (const item of selectedAccessories) {
      if (!item.id || item.quantity <= 0) continue;
      const acc = accessories.find(a => a.id === item.id);
      if (!acc) throw new Error(`Accessory with ID ${item.id} not found.`);
      if (acc.stock < item.quantity) {
        throw new Error(`Not enough stock for '${acc.name}'. In stock: ${acc.stock}, requested: ${item.quantity}`);
      }
      verifiedAccessories.push({
        id: acc.id,
        name: acc.name,
        category: acc.category,
        brand: acc.brand,
        model: acc.model,
        connectivity: acc.connectivity,
        quantity: item.quantity
      });
    }

    // Deduct stock for each selected accessory
    for (const item of verifiedAccessories) {
      const acc = accessories.find(a => a.id === item.id);
      acc.stock -= item.quantity;
    }
    this.saveAccessories(accessories);

    // Determine issuing Helpdesk Officer from logged-in session
    const currentUser = this.getCurrentUser();
    const officerDisplayName = currentUser
      ? `${currentUser.fullName} (${currentUser.title || currentUser.role})`
      : (helpdeskOfficer.trim() || "IT Support Specialist");

    // Create Assignment Record
    const assignments = this.getAssignments();
    const count = assignments.length + 1;
    const year = new Date().getFullYear();
    const assignmentId = `ASG-${year}-${String(count).padStart(3, "0")}`;
    const custodyNumber = `CUST-${year}-${String(count).padStart(3, "0")}`;

    // Update Device status & append Life Cycle event
    const pastAssignments = assignments.filter(a => a.device && a.device.id === device.id);
    const isRedelivery = pastAssignments.length > 0;
    if (!Array.isArray(device.lifecycle)) device.lifecycle = [];
    device.lifecycle.push({
      id: `EVT-ASG-${assignmentId}`,
      type: isRedelivery ? "REDELIVERED" : "DELIVERED",
      date: dateAssigned,
      title: isRedelivery ? "Equipment Redelivered & Reassigned" : "Equipment Delivered & Custody Assigned",
      details: `Custody granted to ${employee.name.trim()} (${employee.id.trim()} - ${employee.department.trim()}). Issued by ${officerDisplayName}. Voucher: ${custodyNumber}.`,
      employee: {
        id: employee.id.trim(),
        name: employee.name.trim(),
        department: employee.department.trim(),
        position: employee.position.trim(),
        location: employee.location.trim()
      },
      officer: officerDisplayName,
      voucherNumber: custodyNumber,
      notes: handoverNotes.trim(),
      badgeColor: isRedelivery ? "purple" : "sky"
    });

    device.status = "Assigned";
    device.assignedTo = {
      employeeId: employee.id,
      name: employee.name,
      department: employee.department,
      position: employee.position,
      location: employee.location
    };
    devices[deviceIndex] = device;
    this.saveDevices(devices);

    const assignmentRecord = {
      id: assignmentId,
      custodyNumber: custodyNumber,
      dateAssigned: dateAssigned,
      status: "Active",
      employee: {
        id: employee.id.trim(),
        name: employee.name.trim(),
        position: employee.position.trim(),
        department: employee.department.trim(),
        location: employee.location.trim(),
        email: employee.email || `${employee.name.toLowerCase().replace(/\s+/g, ".")}@company.com`,
        phone: employee.phone || "N/A"
      },
      device: {
        id: device.id,
        assetTag: device.assetTag,
        name: device.name,
        category: device.category,
        serialNumber: device.serialNumber,
        condition: device.condition,
        specs: device.specs
      },
      accessories: verifiedAccessories,
      helpdeskOfficer: officerDisplayName,
      officerUsername: currentUser ? currentUser.username : "system",
      officerFullName: currentUser ? currentUser.fullName : officerDisplayName,
      handoverNotes: handoverNotes.trim(),
      signatures: signatures || {},
      returnDate: null,
      returnCondition: null,
      returnNotes: null
    };

    assignments.unshift(assignmentRecord);
    this.saveAssignments(assignments);

    // Audit log
    const accSummary = verifiedAccessories.length > 0 
      ? ` + ${verifiedAccessories.reduce((sum, a) => sum + a.quantity, 0)} accessories`
      : "";
    this.logAction(
      "ASSIGNMENT_CREATED",
      `Assigned ${device.name} [S/N: ${device.serialNumber}]${accSummary} to ${employee.name} (${employee.id} - ${employee.department})`,
      officerDisplayName
    );

    return assignmentRecord;
  },

  /**
   * Return / Check-in workflow:
   * 1. Marks assignment as 'Returned'
   * 2. Sets device status back to 'Available' (or 'In Maintenance' if condition damaged)
   * 3. Optionally restocks accessories
   */
  returnAssignment(assignmentId, {
    returnCondition = "Good",
    returnNotes = "",
    returnDate = new Date().toISOString().split("T")[0],
    restockAccessories = true,
    deviceNextStatus = "Available"
  }) {
    const assignments = this.getAssignments();
    const asgIndex = assignments.findIndex(a => a.id === assignmentId);
    if (asgIndex === -1) throw new Error("Assignment not found.");
    const assignment = assignments[asgIndex];

    if (assignment.status === "Returned") {
      throw new Error("This assignment is already marked as returned.");
    }

    // Update Device status
    const devices = this.getDevices();
    const devIndex = devices.findIndex(d => d.id === assignment.device.id);
    if (devIndex !== -1) {
      devices[devIndex].status = deviceNextStatus;
      devices[devIndex].condition = returnCondition;
      devices[devIndex].assignedTo = null;
      this.saveDevices(devices);
    }

    // Restock accessories if selected
    if (restockAccessories && assignment.accessories && assignment.accessories.length > 0) {
      const accessories = this.getAccessories();
      for (const item of assignment.accessories) {
        const acc = accessories.find(a => a.id === item.id);
        if (acc) {
          acc.stock += item.quantity;
        }
      }
      this.saveAccessories(accessories);
    }

    // Update assignment record
    assignment.status = "Returned";
    assignment.returnDate = returnDate;
    assignment.returnCondition = returnCondition;
    assignment.returnNotes = returnNotes;
    assignments[asgIndex] = assignment;
    this.saveAssignments(assignments);

    this.logAction(
      "ASSET_RETURNED",
      `Returned ${assignment.device.name} [S/N: ${assignment.device.serialNumber}] from ${assignment.employee.name} (${assignment.employee.id}). Condition: ${returnCondition}. Device marked as ${deviceNextStatus}.`,
      "IT Helpdesk"
    );

    return assignment;
  },

  // -------------------------------------------------------------
  // CSV TEMPLATES & BULK EXCEL IMPORT
  // -------------------------------------------------------------
  downloadDevicesTemplate() {
    const csvContent = "\uFEFFCategory,Brand,Model,SerialNumber,Specs,Location,Supplier,PONumber,PurchaseDate\r\n" +
      "Laptop,Lenovo,ThinkPad T14 Gen 4,PF49X101,Core i7 16GB 512GB SSD,IT Storage Shelf A-1,Lenovo Direct,PO-2026-01,2026-11-14\r\n" +
      "Laptop,Lenovo,ThinkPad T14 Gen 4,PF49X102,Core i7 16GB 512GB SSD,IT Storage Shelf A-1,Lenovo Direct,PO-2026-01,2026-11-14\r\n" +
      "Desktop PC,Dell,OptiPlex 7010 Micro,DL7010M01,Core i5 16GB DDR5 256GB SSD,IT Storage Room A,Dell Egypt,PO-2026-02,2026-11-14\r\n" +
      "Printer,HP,LaserJet Pro MFP 4101fdw,VNB3K901,Multifunction 42ppm Duplex,IT Storage Room B,HP Official,PO-2026-03,2026-11-14\r\n" +
      "Monitor,Dell,UltraSharp 27\" U2724D,CN0V88NM01,27\" 4K IPS USB-C 90W Hub,IT Storage Shelf M,Dell Egypt,PO-2026-04,2026-11-14\r\n";
    return csvContent;
  },

  downloadAccessoriesTemplate() {
    const csvContent = "\uFEFFCategory,Name,Brand,Connectivity,QuantityAdded,MinThreshold,Location,UnitCost\r\n" +
      "Cable,HDMI to HDMI Cable (2.0m / 6.5ft),AmazonBasics,HDMI 2.0 4K@60Hz,25,8,Cable Rack C-02,8.50\r\n" +
      "Cable,HDMI to DisplayPort Cable (1.8m / 6ft),CableMatters,Active 4K@60Hz,15,5,Cable Rack C-01,14.50\r\n" +
      "Toner,HP 58A Black Original LaserJet Toner,HP,LaserJet Pro M404 series,10,3,Toner Cabinet T-01,115.00\r\n" +
      "Toner,Canon 057 Standard Black Toner,Canon,imageCLASS MF445/MF455,8,2,Toner Cabinet T-02,105.00\r\n" +
      "Mouse,Wireless Optical Mouse (2.4GHz),Logitech,Wireless RF USB Dongle,20,5,Bin M-02,18.50\r\n" +
      "Keyboard,Wired Standard USB Keyboard,Dell,Wired USB-A,15,6,Bin K-01,16.00\r\n";
    return csvContent;
  },

  /**
   * RFC 4180-compliant CSV parser that handles commas inside quotes and multiline strings
   */
  parseCSV(text) {
    if (!text) return [];
    // Normalize newlines and strip BOM if present
    const cleanText = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const lines = [];
    let currentRow = [];
    let currentCell = "";
    let insideQuotes = false;

    for (let i = 0; i < cleanText.length; i++) {
      const char = cleanText[i];
      const nextChar = cleanText[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          currentCell += '"';
          i++; // Skip escaped quote
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === ',' && !insideQuotes) {
        currentRow.push(currentCell.trim());
        currentCell = "";
      } else if (char === '\n' && !insideQuotes) {
        currentRow.push(currentCell.trim());
        if (currentRow.some(c => c.length > 0)) {
          lines.push(currentRow);
        }
        currentRow = [];
        currentCell = "";
      } else {
        currentCell += char;
      }
    }

    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some(c => c.length > 0)) {
        lines.push(currentRow);
      }
    }

    if (lines.length < 2) return [];

    const headers = lines[0].map(h => h.replace(/[^a-zA-Z0-9]/g, "").toLowerCase());
    const result = [];

    for (let r = 1; r < lines.length; r++) {
      const row = lines[r];
      const obj = {};
      for (let h = 0; h < headers.length; h++) {
        obj[headers[h]] = row[h] !== undefined ? row[h] : "";
      }
      result.push(obj);
    }

    return result;
  },

  importBulkDevicesCSV(csvText) {
    const rows = this.parseCSV(csvText);
    if (rows.length === 0) {
      throw new Error("CSV file is empty or does not contain valid data rows.");
    }

    const devices = this.getDevices();
    const importedDevices = [];
    const seenSerials = new Set();
    let currentCount = devices.length;
    const year = new Date().getFullYear();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const category = row.category || "Laptop";
      const brand = row.brand || "Standard";
      const model = row.model || "Hardware";
      const serialNumber = (row.serialnumber || "").trim().toUpperCase();

      if (!serialNumber) {
        throw new Error(`Row ${i + 2}: SerialNumber is required and cannot be empty.`);
      }

      if (seenSerials.has(serialNumber)) {
        throw new Error(`Row ${i + 2}: Duplicate serial number '${serialNumber}' found in CSV.`);
      }
      seenSerials.add(serialNumber);

      if (devices.some(d => d.serialNumber.toLowerCase() === serialNumber.toLowerCase())) {
        throw new Error(`Row ${i + 2}: Device with Serial Number '${serialNumber}' already exists in inventory.`);
      }

      currentCount++;
      const processor = row.processor || row.cpu || "";
      const cores = row.cores || "";
      const ram = row.ram || "";
      const hardDisk = row.harddisk || row.storage || "";
      const specsParts = [];
      if (processor) specsParts.push(cores ? `${processor} (${cores})` : processor);
      if (ram) specsParts.push(ram.toLowerCase().includes("ram") ? ram : `${ram} RAM`);
      if (hardDisk) specsParts.push(hardDisk);
      if (row.specs) specsParts.push(row.specs);
      const compositeSpecs = specsParts.join(" • ") || row.specs || "";

      const newDev = {
        id: "DEV-" + (1000 + currentCount),
        assetTag: `AST-${year}-${String(currentCount).padStart(3, "0")}`,
        name: `${brand} ${model}`,
        category: category,
        brand: brand,
        model: model,
        serialNumber: serialNumber,
        status: "Available",
        condition: "New",
        specs: compositeSpecs,
        processor: processor,
        cores: cores,
        ram: ram,
        hardDisk: hardDisk,
        location: row.location || "IT Storage",
        purchaseDate: row.purchasedate || new Date().toISOString().split("T")[0],
        supplier: row.supplier || "",
        poNumber: row.ponumber || "",
        assignedTo: null
      };

      importedDevices.push(newDev);
      devices.unshift(newDev);
    }

    this.saveDevices(devices);
    const currentUser = this.getCurrentUser();
    this.logAction(
      "CSV_BULK_DEVICE_IMPORT",
      `Excel Import: Appended ${importedDevices.length} new hardware devices into stock`,
      currentUser ? currentUser.fullName : "IT Admin"
    );

    return importedDevices;
  },

  importBulkAccessoriesCSV(csvText) {
    const rows = this.parseCSV(csvText);
    if (rows.length === 0) {
      throw new Error("CSV file is empty or does not contain valid data rows.");
    }

    const accessories = this.getAccessories();
    let totalUnitsAdded = 0;
    let itemsUpdated = 0;
    let itemsCreated = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const name = (row.name || "").trim();
      const qtyAdded = parseInt(row.quantityadded || row.quantity || row.stock, 10) || 0;

      if (!name) continue;
      if (qtyAdded < 0) {
        throw new Error(`Row ${i + 2}: Quantity cannot be negative.`);
      }

      // Check if accessory already exists by exact name
      const existing = accessories.find(a => a.name.toLowerCase() === name.toLowerCase());

      if (existing) {
        existing.stock += qtyAdded;
        if (row.location) existing.location = row.location;
        if (row.minthreshold) existing.minThreshold = parseInt(row.minthreshold, 10) || existing.minThreshold;
        if (row.unitcost) existing.unitCost = parseFloat(row.unitcost) || existing.unitCost;
        itemsUpdated++;
      } else {
        const newAcc = {
          id: "ACC-" + String(Date.now() + i).slice(-6),
          name: name,
          category: row.category || "Cable",
          brand: row.brand || "",
          model: row.model || "",
          connectivity: row.connectivity || "",
          stock: qtyAdded,
          minThreshold: parseInt(row.minthreshold, 10) || 4,
          location: row.location || "IT Storage",
          unitCost: parseFloat(row.unitcost) || 0,
          description: row.description || ""
        };
        accessories.push(newAcc);
        itemsCreated++;
      }
      totalUnitsAdded += qtyAdded;
    }

    this.saveAccessories(accessories);
    const currentUser = this.getCurrentUser();
    this.logAction(
      "CSV_BULK_ACCESSORY_IMPORT",
      `Excel Import: Added ${totalUnitsAdded} accessory units (${itemsCreated} new items, ${itemsUpdated} existing restocked)`,
      currentUser ? currentUser.fullName : "IT Admin"
    );

    return { totalUnitsAdded, itemsCreated, itemsUpdated };
  },

  /**
   * Comprehensive Employee Exit / Offboarding Return Clearance
   * Item-by-item verification with automatic restocking of verified accessories
   */
  processItemizedReturn(assignmentId, {
    primaryDeviceReturned = true,
    primaryDeviceCondition = "Good", // Good, Needs Repair, Damaged, Lost
    returnedAccessories = [], // array of { id, quantityReturned, condition: "Good"|"Damaged"|"Lost", restock: boolean }
    returnDate = new Date().toISOString().split("T")[0],
    returnNotes = "",
    receivingOfficer = "",
    signatures = {}
  }) {
    const assignments = this.getAssignments();
    const asgIndex = assignments.findIndex(a => a.id === assignmentId);
    if (asgIndex === -1) throw new Error("Assignment not found.");
    const assignment = assignments[asgIndex];

    if (assignment.status === "Returned") {
      throw new Error("This assignment has already been processed for clearance.");
    }

    // 1. Process Primary Hardware Device Return
    const devices = this.getDevices();
    const devIndex = devices.findIndex(d => d.id === assignment.device.id);

    let deviceNextStatus = "Available";
    if (!primaryDeviceReturned || primaryDeviceCondition === "Lost") {
      deviceNextStatus = "Retired"; // or Lost
    } else if (primaryDeviceCondition === "Needs Repair") {
      deviceNextStatus = "In Maintenance";
    } else if (primaryDeviceCondition === "Damaged") {
      deviceNextStatus = "Retired";
    }

    const year = new Date().getFullYear();
    const clearanceVoucherNumber = `CLR-${year}-${String(assignments.length + 1).padStart(3, "0")}`;

    const currentUser = this.getCurrentUser();
    const finalOfficer = receivingOfficer.trim() || (currentUser ? `${currentUser.fullName} (${currentUser.title || currentUser.role})` : "IT Support Specialist");

    if (devIndex !== -1) {
      if (!Array.isArray(devices[devIndex].lifecycle)) devices[devIndex].lifecycle = [];
      devices[devIndex].lifecycle.push({
        id: `EVT-RET-${clearanceVoucherNumber}`,
        type: "RETURNED",
        date: returnDate,
        title: "Equipment Returned & Offboarding Clearance",
        details: `Returned by ${assignment.employee.name} (${assignment.employee.id} - ${assignment.employee.department}). Condition upon return: '${primaryDeviceCondition}'. Next status: '${deviceNextStatus}'. Cleared by ${finalOfficer}.`,
        employee: {
          id: assignment.employee.id,
          name: assignment.employee.name,
          department: assignment.employee.department
        },
        condition: primaryDeviceCondition,
        officer: finalOfficer,
        voucherNumber: clearanceVoucherNumber,
        notes: returnNotes,
        badgeColor: "indigo"
      });
      devices[devIndex].status = deviceNextStatus;
      devices[devIndex].condition = primaryDeviceCondition;
      devices[devIndex].assignedTo = null;
      this.saveDevices(devices);
    }

    // 2. Process Itemized Accessories Return & Restocking
    const accessories = this.getAccessories();
    let totalRestockedCount = 0;
    const clearanceAccessories = [];

    for (const item of returnedAccessories) {
      const acc = accessories.find(a => a.id === item.id);
      const qtyReturned = parseInt(item.quantityReturned, 10) || 0;
      const shouldRestock = !!item.restock && qtyReturned > 0 && item.condition === "Good";

      if (shouldRestock && acc) {
        acc.stock += qtyReturned;
        totalRestockedCount += qtyReturned;
      }

      clearanceAccessories.push({
        id: item.id,
        name: item.name || (acc ? acc.name : "Accessory"),
        quantityOriginallyIssued: item.quantityOriginallyIssued || 1,
        quantityReturned: qtyReturned,
        condition: item.condition || "Good",
        restockedToInventory: shouldRestock
      });
    }

    if (totalRestockedCount > 0) {
      this.saveAccessories(accessories);
    }

    // 3. Determine overall clearance status (Full or Partial)
    const hasMissingDevice = !primaryDeviceReturned || primaryDeviceCondition === "Lost";
    const hasMissingAccessories = clearanceAccessories.some(a => a.quantityReturned < a.quantityOriginallyIssued || a.condition !== "Good");
    const clearanceStatus = (hasMissingDevice || hasMissingAccessories) ? "Partially Returned / With Deficiencies" : "Cleared in Full (Complete)";

    // Update assignment record with full clearance documentation
    assignment.status = "Returned";
    assignment.returnDate = returnDate;
    assignment.returnCondition = primaryDeviceCondition;
    assignment.returnNotes = returnNotes;
    assignment.clearanceDetails = {
      clearanceVoucherNumber: clearanceVoucherNumber,
      clearanceStatus: clearanceStatus,
      returnDate: returnDate,
      receivingOfficer: finalOfficer,
      primaryDeviceReturned: primaryDeviceReturned,
      primaryDeviceCondition: primaryDeviceCondition,
      primaryDeviceNextStatus: deviceNextStatus,
      accessoriesClearance: clearanceAccessories,
      signatures: signatures || {},
      notes: returnNotes
    };

    assignments[asgIndex] = assignment;
    this.saveAssignments(assignments);

    // Audit log
    this.logAction(
      "EMPLOYEE_OFFBOARDING_CLEARANCE",
      `Offboarding Clearance: ${assignment.employee.name} (${assignment.employee.id}) returned ${assignment.device.name}. Hardware: ${primaryDeviceCondition}. ${totalRestockedCount} accessories restocked back to inventory. Status: ${clearanceStatus}.`,
      finalOfficer
    );

    return assignment;
  },
  getLogs() {
    try {
      return JSON.parse(localStorage.getItem(this.KEYS.LOGS)) || [];
    } catch (e) {
      return [];
    }
  },

  logAction(type, description, user = "System") {
    const logs = this.getLogs();
    logs.unshift({
      id: "LOG-" + String(Date.now()).slice(-6),
      timestamp: new Date().toISOString(),
      type: type,
      description: description,
      user: user
    });
    // Keep max 200 logs
    if (logs.length > 200) logs.pop();
    localStorage.setItem(this.KEYS.LOGS, JSON.stringify(logs));
    this.apiSync();
  },

  // -------------------------------------------------------------
  // DASHBOARD STATISTICS
  // -------------------------------------------------------------
  getDashboardStats() {
    const devices = this.getDevices();
    const accessories = this.getAccessories();
    const assignments = this.getAssignments();

    const totalDevices = devices.length;
    const assignedDevices = devices.filter(d => d.status === "Assigned").length;
    const availableDevices = devices.filter(d => d.status === "Available").length;
    const maintenanceDevices = devices.filter(d => d.status === "In Maintenance").length;

    const lowStockAccessories = accessories.filter(a => a.stock <= a.minThreshold);
    const activeAssignments = assignments.filter(a => a.status === "Active").length;

    // By category
    const categoryCount = {};
    devices.forEach(d => {
      categoryCount[d.category] = (categoryCount[d.category] || 0) + 1;
    });

    return {
      totalDevices,
      assignedDevices,
      availableDevices,
      maintenanceDevices,
      totalAccessories: accessories.reduce((sum, a) => sum + a.stock, 0),
      lowStockAccessories,
      activeAssignments,
      categoryCount
    };
  },

  // -------------------------------------------------------------
  // BACKUP & EXPORTS
  // -------------------------------------------------------------
  exportJSON() {
    const exportData = {
      version: "1.0",
      exportedAt: new Date().toISOString(),
      devices: this.getDevices(),
      accessories: this.getAccessories(),
      assignments: this.getAssignments(),
      logs: this.getLogs(),
      users: this.getUsers()
    };
    return JSON.stringify(exportData, null, 2);
  },

  importJSON(jsonString) {
    const data = JSON.parse(jsonString);
    if (!Array.isArray(data.devices) || !Array.isArray(data.accessories)) {
      throw new Error("Invalid backup format. Missing devices or accessories arrays.");
    }
    localStorage.setItem(this.KEYS.DEVICES, JSON.stringify(data.devices));
    localStorage.setItem(this.KEYS.ACCESSORIES, JSON.stringify(data.accessories));
    localStorage.setItem(this.KEYS.ASSIGNMENTS, JSON.stringify(data.assignments || []));
    localStorage.setItem(this.KEYS.LOGS, JSON.stringify(data.logs || []));
    if (Array.isArray(data.users)) {
      localStorage.setItem(this.KEYS.USERS, JSON.stringify(data.users));
    }
    this.logAction("DATA_IMPORT", "Full database restored from JSON backup", this.getCurrentUser()?.fullName || "IT Admin");
    return true;
  },

  exportDevicesCSV() {
    const devices = this.getDevices();
    const headers = ["Asset Tag", "Device Name", "Category", "Brand", "Model", "Serial Number", "Status", "Condition", "Location", "Assigned Employee ID", "Assigned Employee Name", "Department", "Work Location"];
    const rows = devices.map(d => [
      `"${d.assetTag || ""}"`,
      `"${d.name || ""}"`,
      `"${d.category || ""}"`,
      `"${d.brand || ""}"`,
      `"${d.model || ""}"`,
      `"${d.serialNumber || ""}"`,
      `"${d.status || ""}"`,
      `"${d.condition || ""}"`,
      `"${d.location || ""}"`,
      `"${d.assignedTo ? d.assignedTo.employeeId : ""}"`,
      `"${d.assignedTo ? d.assignedTo.name : ""}"`,
      `"${d.assignedTo ? d.assignedTo.department : ""}"`,
      `"${d.assignedTo ? d.assignedTo.location : ""}"`
    ]);
    return [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");
  },

  exportAssignmentsCSV() {
    const assignments = this.getAssignments();
    const headers = ["Voucher Number", "Date Assigned", "Status", "Employee ID", "Employee Name", "Position", "Department", "Work Location", "Device Name", "Serial Number", "Asset Tag", "Accessories List", "Helpdesk Officer", "Return Date", "Return Condition"];
    const rows = assignments.map(a => {
      const accList = (a.accessories || []).map(acc => `${acc.quantity}x ${acc.name}`).join("; ");
      return [
        `"${a.custodyNumber || a.id}"`,
        `"${a.dateAssigned}"`,
        `"${a.status}"`,
        `"${a.employee.id}"`,
        `"${a.employee.name}"`,
        `"${a.employee.position}"`,
        `"${a.employee.department}"`,
        `"${a.employee.location}"`,
        `"${a.device.name}"`,
        `"${a.device.serialNumber}"`,
        `"${a.device.assetTag}"`,
        `"${accList}"`,
        `"${a.helpdeskOfficer}"`,
        `"${a.returnDate || ""}"`,
        `"${a.returnCondition || ""}"`
      ];
    });
    return [headers.join(","), ...rows.map(r => r.join(","))].join("\r\n");
  },

  // -------------------------------------------------------------
  // NOTIFICATIONS & WEBHOOK INTEGRATIONS
  // -------------------------------------------------------------
  getNotificationSettings() {
    try {
      const stored = localStorage.getItem(this.KEYS.WEBHOOKS);
      if (stored) return JSON.parse(stored);
    } catch (e) {}
    return {
      webhookUrl: "",
      channelName: "IT-Alerts",
      notifyLowStock: true,
      notifyWarranty: true,
      notifyAssignment: true,
      warrantyThresholdDays: 60
    };
  },

  saveNotificationSettings(settings) {
    localStorage.setItem(this.KEYS.WEBHOOKS, JSON.stringify(settings));
    this.logAction("SETTINGS_UPDATED", "Updated Webhook & Notification preferences", this.getCurrentUser()?.fullName || "Admin");
  },

  async triggerWebhookAlert(title, message, type = "ALERT") {
    const settings = this.getNotificationSettings();
    if (!settings.webhookUrl || !settings.webhookUrl.trim()) return false;

    // Use backend proxy to avoid browser CORS, with fallback
    try {
      const res = await fetch("/api/webhook/test", {
        method: "POST",
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          url: settings.webhookUrl.trim(),
          title: title,
          message: message,
          type: type
        })
      });
      if (res.ok) {
        const data = await res.json();
        return data.success;
      }
    } catch (e) {
      // Direct POST fallback
      try {
        await fetch(settings.webhookUrl.trim(), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: `[${title}] ${message}` }),
          mode: "no-cors"
        });
        return true;
      } catch (err) {}
    }
    return false;
  },

  checkExpiringWarranties(daysThreshold = 60) {
    const devices = this.getDevices();
    const now = new Date();
    const upcoming = [];

    for (const d of devices) {
      if (!d.warrantyUntil) continue;
      const wDate = new Date(d.warrantyUntil);
      const diffDays = Math.ceil((wDate - now) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays <= daysThreshold) {
        upcoming.push({
          device: d,
          daysLeft: diffDays,
          warrantyUntil: d.warrantyUntil
        });
      }
    }
    return upcoming.sort((a, b) => a.daysLeft - b.daysLeft);
  }
};

// Initialize store immediately on load
Store.init();
