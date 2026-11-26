/**
 * Helpdesk Inventory System - UI Controller & Event Handlers
 */

const App = {
  activeTab: "dashboard",
  adjustingItem: null,
  adjustMode: 1, // 1 for add, -1 for deduct
  parsedCsvRows: null,
  parsedCsvTarget: "hardware",
  rawCsvText: "",

  async init() {
    await Store.init();
    const user = Store.getCurrentUser();
    if (!user) {
      this.openLoginModal();
      return;
    }
    this.updateAuthUI();
    this.renderAll();
    this.setupDefaults();
    this.initSignatures();
    this.populateWebhookSettings();
    lucide.createIcons();
  },

  setupDefaults() {
    // Set default date in assignment form to today
    const dateInput = document.getElementById("asgDate");
    if (dateInput) {
      dateInput.value = new Date().toISOString().split("T")[0];
    }
    this.syncOfficerField();
  },

  syncOfficerField() {
    const officerInput = document.getElementById("asgOfficer");
    const user = Store.getCurrentUser();
    if (officerInput && user) {
      officerInput.value = `${user.fullName} (${user.title || user.role})`;
    }
  },

  // -------------------------------------------------------------
  // DIGITAL SIGNATURE PADS (HTML5 CANVAS)
  // -------------------------------------------------------------
  signaturePads: {},

  initSignatures() {
    this.setupSignatureCanvas("canvasAsgEmpSignature", "hintAsgEmpSignature", "asgEmployee");
    this.setupSignatureCanvas("canvasAsgOfficerSignature", "hintAsgOfficerSignature", "asgOfficer");
    this.setupSignatureCanvas("canvasRetEmpSignature", "hintRetEmpSignature", "retEmployee");
    this.setupSignatureCanvas("canvasRetOfficerSignature", "hintRetOfficerSignature", "retOfficer");
  },

  setupSignatureCanvas(canvasId, hintId, padKey) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const hint = document.getElementById(hintId);

    // Set resolution & smooth rendering
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = (rect.width || 350) * dpr;
    canvas.height = (rect.height || 100) * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0f172a";

    let drawing = false;
    let hasDrawn = false;

    const getPos = (e) => {
      const b = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: clientX - b.left,
        y: clientY - b.top
      };
    };

    const startDraw = (e) => {
      drawing = true;
      hasDrawn = true;
      if (hint) hint.classList.add("hidden");
      const pos = getPos(e);
      ctx.beginPath();
      ctx.moveTo(pos.x, pos.y);
      if (e.cancelable && e.type.startsWith("touch")) e.preventDefault();
    };

    const drawMove = (e) => {
      if (!drawing) return;
      const pos = getPos(e);
      ctx.lineTo(pos.x, pos.y);
      ctx.stroke();
      if (e.cancelable && e.type.startsWith("touch")) e.preventDefault();
    };

    const stopDraw = () => {
      drawing = false;
    };

    canvas.addEventListener("mousedown", startDraw);
    canvas.addEventListener("mousemove", drawMove);
    window.addEventListener("mouseup", stopDraw);

    canvas.addEventListener("touchstart", startDraw, { passive: false });
    canvas.addEventListener("touchmove", drawMove, { passive: false });
    window.addEventListener("touchend", stopDraw);

    this.signaturePads[padKey] = {
      canvas,
      ctx,
      hint,
      hasDrawn: () => hasDrawn,
      clear: () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        hasDrawn = false;
        if (hint) hint.classList.remove("hidden");
      },
      toDataURL: () => {
        if (!hasDrawn) return null;
        return canvas.toDataURL("image/png");
      },
      drawStamp: (text) => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.save();
        ctx.font = "italic bold 16px 'Brush Script MT', cursive, sans-serif";
        ctx.fillStyle = "#0369a1";
        ctx.fillText(text, 25, 45);
        ctx.font = "10px sans-serif";
        ctx.fillStyle = "#0284c7";
        ctx.fillText("✔ VERIFIED IT CUSTODIAN", 25, 65);
        ctx.restore();
        hasDrawn = true;
        if (hint) hint.classList.add("hidden");
      }
    };
  },

  clearSignature(padKey) {
    if (this.signaturePads[padKey]) {
      this.signaturePads[padKey].clear();
    }
  },

  useOfficerStamp(padKey) {
    const user = Store.getCurrentUser();
    const stampText = user ? `${user.fullName}` : "IT Custody Authorized";
    if (this.signaturePads[padKey]) {
      this.signaturePads[padKey].drawStamp(stampText);
    }
  },

  getSignatureData(padKey) {
    if (this.signaturePads[padKey]) {
      return this.signaturePads[padKey].toDataURL();
    }
    return null;
  },

  updateAuthUI() {
    const user = Store.getCurrentUser();
    if (!user) {
      this.openLoginModal();
      return;
    }

    // Top Bar Info
    const avatar = document.getElementById("navUserAvatar");
    const nameEl = document.getElementById("navUserName");
    const roleEl = document.getElementById("navUserRole");
    const titleEl = document.getElementById("navUserTitle");

    if (avatar) avatar.textContent = (user.fullName || user.username).charAt(0).toUpperCase();
    if (nameEl) nameEl.textContent = user.fullName || user.username;
    if (roleEl) {
      roleEl.textContent = user.role;
      if (user.role === "Admin") {
        roleEl.className = "text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30";
      } else if (user.role === "Technician") {
        roleEl.className = "text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30";
      } else {
        roleEl.className = "text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-slate-500/20 text-slate-300 border border-slate-500/30";
      }
    }
    if (titleEl) titleEl.textContent = user.title || (user.role === "Admin" ? "IT Administrator" : "Desktop Support");

    // Role-based visibility
    const canManageUsers = Store.hasPrivilege("canManageUsers");
    const tabUsersBtn = document.getElementById("tabBtnUsers");
    if (tabUsersBtn) {
      if (canManageUsers) {
        tabUsersBtn.classList.remove("hidden");
      } else {
        tabUsersBtn.classList.add("hidden");
        if (this.activeTab === "users") {
          this.switchTab("dashboard");
        }
      }
    }

    const canAssign = Store.hasPrivilege("canAssign");
    const btnHeaderAssign = document.getElementById("btnHeaderAssign");
    if (btnHeaderAssign) {
      btnHeaderAssign.style.display = canAssign ? "inline-flex" : "none";
    }

    const canManageDevices = Store.hasPrivilege("canManageDevices");
    const btnHeaderAddDevice = document.getElementById("btnHeaderAddDevice");
    if (btnHeaderAddDevice) {
      btnHeaderAddDevice.style.display = canManageDevices ? "inline-flex" : "none";
    }

    this.syncOfficerField();
  },

  renderAll() {
    this.updateAuthUI();
    this.renderDashboard();
    this.renderStock();
    this.renderDevices();
    this.renderAccessories();
    this.populateAssignForm();
    this.renderCustody();
    this.renderAuditLog();
    this.renderUsers();
    lucide.createIcons();
  },

  // -------------------------------------------------------------
  // TAB NAVIGATION
  // -------------------------------------------------------------
  switchTab(tabId) {
    if (tabId === "users") {
      const user = Store.getCurrentUser();
      if (!user || user.role !== "Admin") {
        this.showToast("Access Denied: Only system Administrators can access Users & Privileges.");
        this.switchTab("dashboard");
        return;
      }
    }

    this.activeTab = tabId;

    // Toggle tab panels
    document.querySelectorAll(".tab-content").forEach(el => {
      el.classList.add("hidden");
    });
    const target = document.getElementById(`tab-${tabId}`);
    if (target) {
      target.classList.remove("hidden");
    }

    // Toggle active button style
    document.querySelectorAll(".tab-btn").forEach(btn => {
      if (btn.dataset.tab === tabId) {
        btn.classList.add("bg-slate-900", "text-white", "shadow");
        btn.classList.remove("text-slate-300");
      } else {
        btn.classList.remove("bg-slate-900", "text-white", "shadow");
        btn.classList.add("text-slate-300");
      }
    });

    // Re-render tab data
    if (tabId === "dashboard") this.renderDashboard();
    if (tabId === "stock") this.renderStock();
    if (tabId === "devices") this.renderDevices();
    if (tabId === "accessories") this.renderAccessories();
    if (tabId === "assign") this.populateAssignForm();
    if (tabId === "active-assignments") this.renderCustody();
    if (tabId === "audit-log") this.renderAuditLog();
    if (tabId === "users") this.renderUsers();

    lucide.createIcons();
    window.scrollTo({ top: 0, behavior: "smooth" });
  },

  openAssignTab(preselectedDeviceId = null) {
    this.switchTab("assign");
    if (preselectedDeviceId) {
      const select = document.getElementById("asgDeviceId");
      if (select) {
        select.value = preselectedDeviceId;
        this.handleDeviceSelectionChange();
      }
    }
  },

  // -------------------------------------------------------------
  // DASHBOARD
  // -------------------------------------------------------------
  renderDashboard() {
    const stats = Store.getDashboardStats();

    document.getElementById("statTotalDevices").textContent = stats.totalDevices;
    document.getElementById("statAvailableDevices").textContent = stats.availableDevices;
    document.getElementById("statAssignedDevices").textContent = stats.assignedDevices;
    document.getElementById("statTotalAccessories").textContent = stats.totalAccessories;

    // Low stock alert banner
    const banner = document.getElementById("lowStockBanner");
    const list = document.getElementById("lowStockList");
    if (stats.lowStockAccessories.length > 0) {
      banner.classList.remove("hidden");
      list.innerHTML = stats.lowStockAccessories.map(a => `
        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-100 text-amber-800 font-medium">
          <strong>${a.name}</strong>: only ${a.stock} left (Min: ${a.minThreshold})
        </span>
      `).join("");
    } else {
      banner.classList.add("hidden");
    }

    // Hardware breakdown bars
    const breakdown = document.getElementById("categoryBreakdown");
    const categories = Object.keys(stats.categoryCount);
    if (categories.length === 0) {
      breakdown.innerHTML = `<p class="text-xs text-slate-400">No hardware registered yet.</p>`;
    } else {
      breakdown.innerHTML = categories.map(cat => {
        const count = stats.categoryCount[cat];
        const pct = Math.round((count / (stats.totalDevices || 1)) * 100);
        return `
          <div>
            <div class="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <span>${cat}</span>
              <span>${count} (${pct}%)</span>
            </div>
            <div class="w-full bg-slate-100 rounded-full h-2">
              <div class="bg-sky-500 h-2 rounded-full" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      }).join("");
    }

    // Recent assignments
    const recentTable = document.getElementById("dashboardRecentAssignments");
    const recent = Store.getAssignments().slice(0, 5);
    if (recent.length === 0) {
      recentTable.innerHTML = `<tr><td colspan="5" class="py-4 text-center text-slate-400">No equipment assignments recorded yet.</td></tr>`;
    } else {
      recentTable.innerHTML = recent.map(asg => `
        <tr class="hover:bg-slate-50">
          <td class="py-2.5 px-3 font-mono font-semibold text-sky-700">${asg.custodyNumber || asg.id}</td>
          <td class="py-2.5 px-3">
            <div class="font-bold text-slate-800">${asg.employee.name}</div>
            <div class="text-[11px] text-slate-500">${asg.employee.id} &bull; ${asg.employee.department}</div>
          </td>
          <td class="py-2.5 px-3">
            <div class="font-medium text-slate-800">${asg.device.name}</div>
            <div class="text-[11px] font-mono text-slate-500">S/N: ${asg.device.serialNumber}</div>
          </td>
          <td class="py-2.5 px-3 text-slate-600">${asg.dateAssigned}</td>
          <td class="py-2.5 px-3 text-right">
            <button onclick="App.openReceiptModal('${asg.id}')" class="text-xs font-semibold text-sky-600 hover:text-sky-800 bg-sky-50 hover:bg-sky-100 px-2 py-1 rounded">
              View Custody
            </button>
          </td>
        </tr>
      `).join("");
    }
  },

  // -------------------------------------------------------------
  // STOCK & QUANTITIES MASTER TAB
  // -------------------------------------------------------------
  renderStock() {
    const stockSummary = Store.getStockMasterSummary();
    const search = (document.getElementById("stockSearchInput")?.value || "").toLowerCase().trim();
    const catFilter = document.getElementById("stockCategoryFilter")?.value || "ALL";
    const statusFilter = document.getElementById("stockStatusFilter")?.value || "ALL";

    // 1. Update Top Metric Stat Cards
    const totalAvailHw = stockSummary.hardware.reduce((sum, h) => sum + h.inStock, 0);
    const totalAssignedHw = stockSummary.hardware.reduce((sum, h) => sum + h.inUse, 0);
    const totalAccStock = stockSummary.accessories.reduce((sum, a) => sum + a.inStock, 0);
    const totalAlerts = stockSummary.all.filter(i => i.statusLevel === "LOW_STOCK" || i.statusLevel === "OUT_OF_STOCK").length;

    const elAvail = document.getElementById("stockMetricAvailableHw");
    const elAsgd = document.getElementById("stockMetricAssignedHw");
    const elAcc = document.getElementById("stockMetricAccessoriesTotal");
    const elAlrts = document.getElementById("stockMetricAlerts");

    if (elAvail) elAvail.textContent = totalAvailHw;
    if (elAsgd) elAsgd.textContent = totalAssignedHw;
    if (elAcc) elAcc.textContent = totalAccStock;
    if (elAlrts) elAlrts.textContent = totalAlerts;

    // 2. Filter Stock Items
    let items = stockSummary.all;

    if (catFilter === "HARDWARE") {
      items = items.filter(i => i.type === "Hardware");
    } else if (catFilter === "CONSUMABLES") {
      items = items.filter(i => i.type === "Consumable");
    } else if (catFilter !== "ALL") {
      items = items.filter(i => i.category === catFilter);
    }

    if (statusFilter !== "ALL") {
      items = items.filter(i => i.statusLevel === statusFilter);
    }

    if (search) {
      items = items.filter(i => 
        (i.name && i.name.toLowerCase().includes(search)) ||
        (i.category && i.category.toLowerCase().includes(search)) ||
        (i.specs && i.specs.toLowerCase().includes(search)) ||
        (i.location && i.location.toLowerCase().includes(search)) ||
        (i.items && i.items.some(dev => dev.serialNumber.toLowerCase().includes(search) || dev.assetTag.toLowerCase().includes(search)))
      );
    }

    const tbody = document.getElementById("stockTableBody");
    if (!tbody) return;

    if (items.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" class="py-8 text-center text-slate-400">No inventory items match your filter criteria.</td></tr>`;
      return;
    }

    tbody.innerHTML = items.map(item => {
      const isHardware = item.type === "Hardware";

      // Select icon
      let iconName = "box";
      if (item.category === "Laptop") iconName = "laptop";
      else if (item.category === "Desktop PC") iconName = "monitor";
      else if (item.category === "Printer") iconName = "printer";
      else if (item.category === "Monitor") iconName = "tv";
      else if (item.category === "Mouse") iconName = "mouse";
      else if (item.category === "Keyboard") iconName = "keyboard";
      else if (item.category === "Cable") iconName = "cable";
      else if (item.category === "Toner") iconName = "cylinder";
      else if (item.category === "Charger") iconName = "zap";

      // Stock Status Badge
      let statusBadge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 whitespace-nowrap"><i data-lucide="check" class="w-3 h-3"></i> In Stock</span>`;
      if (item.statusLevel === "LOW_STOCK") {
        statusBadge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap"><i data-lucide="alert-triangle" class="w-3 h-3"></i> Low Stock</span>`;
      } else if (item.statusLevel === "OUT_OF_STOCK") {
        statusBadge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300 whitespace-nowrap"><i data-lucide="x-circle" class="w-3 h-3"></i> Out of Stock</span>`;
      }

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-2 px-3">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-lg ${isHardware ? 'bg-sky-50 text-sky-600 border border-sky-200' : 'bg-emerald-50 text-emerald-600 border border-emerald-200'} flex items-center justify-center shrink-0">
                <i data-lucide="${iconName}" class="w-4 h-4"></i>
              </div>
              <div class="min-w-0">
                <h4 class="font-bold text-slate-800 text-xs sm:text-sm leading-snug">${item.name}</h4>
                <p class="text-[11px] text-slate-500 truncate max-w-xs">${item.specs || item.model || ""}</p>
              </div>
            </div>
          </td>
          <td class="py-2 px-2.5">
            <span class="inline-block text-[11px] font-semibold px-2 py-0.5 rounded ${isHardware ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-100 text-slate-700'} whitespace-nowrap">
              ${item.category}
            </span>
          </td>
          <td class="py-2 px-2.5 text-[11px] font-mono text-slate-600">${item.location || 'IT Storage'}</td>
          
          <!-- In Stock (Available) -->
          <td class="py-2 px-2.5 text-center">
            <span class="text-sm sm:text-base font-black ${item.inStock === 0 ? 'text-rose-600' : (item.inStock <= item.minThreshold ? 'text-amber-600' : 'text-emerald-600')}">
              ${item.inStock}
            </span>
          </td>

          <!-- In Use (Assigned) -->
          <td class="py-2 px-2.5 text-center text-xs font-semibold text-slate-700">
            ${isHardware ? item.inUse : '<span class="text-slate-300">-</span>'}
          </td>

          <!-- Total Owned -->
          <td class="py-2 px-2.5 text-center text-xs font-bold text-slate-900">
            ${isHardware ? item.total : item.inStock}
          </td>

          <td class="py-2 px-2.5">${statusBadge}</td>

          <td class="py-2 px-3 text-right whitespace-nowrap">
            ${isHardware ? `
              <button onclick="App.openSerialModal('${item.id}')" class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition">
                <i data-lucide="list" class="w-3.5 h-3.5"></i>
                <span>Serials (${item.total})</span>
              </button>
            ` : `
              <button onclick="App.openStockAdjustModal('${item.id}', 1)" class="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition">
                <i data-lucide="plus" class="w-3.5 h-3.5"></i>
                <span>Restock</span>
              </button>
            `}
          </td>
        </tr>
      `;
    }).join("");

    lucide.createIcons();
  },

  // -------------------------------------------------------------
  // SERIAL NUMBERS EXPLORER MODAL (FOR HARDWARE INVENTORY)
  // -------------------------------------------------------------
  openSerialModal(modelKey) {
    const stockSummary = Store.getStockMasterSummary();
    const hw = stockSummary.hardware.find(h => h.id === modelKey);
    if (!hw) return;

    document.getElementById("serialModalModelName").textContent = `${hw.brand} ${hw.model} (${hw.category})`;
    document.getElementById("serialModalSpecs").textContent = `${hw.specs || "Standard configuration"} &bull; Total Owned: ${hw.total} (Available in Storage: ${hw.inStock}, Assigned: ${hw.inUse})`;

    const tbody = document.getElementById("serialTableBody");
    tbody.innerHTML = hw.items.map(dev => {
      const isAvail = dev.status === "Available";
      let locationText = `<span class="text-slate-500 font-mono">In IT Storage (${hw.location})</span>`;
      if (dev.status === "Assigned" && dev.assignedTo) {
        locationText = `
          <div>
            <span class="font-bold text-slate-800">${dev.assignedTo.name}</span>
            <span class="text-slate-400">(${dev.assignedTo.employeeId})</span>
            <div class="text-[10px] text-slate-500">${dev.assignedTo.department} &bull; ${dev.assignedTo.location}</div>
          </div>
        `;
      }

      return `
        <tr class="hover:bg-slate-50">
          <td class="py-2.5 px-3 font-mono font-bold text-slate-700">${dev.assetTag}</td>
          <td class="py-2.5 px-3 font-mono font-black text-slate-900">${dev.serialNumber}</td>
          <td class="py-2.5 px-3">
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${isAvail ? 'bg-emerald-100 text-emerald-800' : 'bg-sky-100 text-sky-800'}">
              ${dev.status}
            </span>
          </td>
          <td class="py-2.5 px-3 text-slate-600">${dev.condition || "Good"}</td>
          <td class="py-2.5 px-3">${locationText}</td>
          <td class="py-2.5 px-3 text-right">
            ${isAvail ? `
              <button onclick="App.closeSerialModal(); App.openAssignTab('${dev.id}')" class="px-2 py-1 text-xs font-bold rounded bg-sky-600 hover:bg-sky-500 text-white shadow-xs">
                Assign
              </button>
            ` : `<span class="text-xs text-slate-400">In Use</span>`}
          </td>
        </tr>
      `;
    }).join("");

    document.getElementById("serialModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeSerialModal() {
    document.getElementById("serialModal").classList.add("hidden");
  },

  // -------------------------------------------------------------
  // BULK STOCK INTAKE MODAL (DEVICES & ACCESSORIES)
  // -------------------------------------------------------------
  openBulkStockModal(defaultMode = "device") {
    this.switchBulkMode(defaultMode);

    // Populate accessories multi-restock table
    const accessories = Store.getAccessories();
    const tbody = document.getElementById("bulkAccessoryTableBody");
    if (tbody) {
      tbody.innerHTML = accessories.map(a => `
        <tr class="hover:bg-slate-50">
          <td class="py-2.5 px-3">
            <div class="font-bold text-slate-800">${a.name}</div>
            <div class="text-[10px] text-slate-500">${a.connectivity || a.model || a.description || ""}</div>
          </td>
          <td class="py-2.5 px-3 text-slate-600">${a.category}</td>
          <td class="py-2.5 px-3 font-bold text-slate-800">${a.stock} units</td>
          <td class="py-2.5 px-3">
            <div class="flex items-center gap-1">
              <span class="text-emerald-600 font-bold text-xs">+</span>
              <input type="number" min="0" value="0" data-acc-id="${a.id}" class="bulk-acc-input w-20 px-2 py-1 border border-slate-300 rounded text-center text-xs font-bold focus:ring-1 focus:ring-emerald-500">
            </div>
          </td>
        </tr>
      `).join("");
    }

    document.getElementById("bulkDevDate").value = new Date().toISOString().split("T")[0];
    document.getElementById("bulkStockModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeBulkStockModal() {
    document.getElementById("bulkStockModal").classList.add("hidden");
  },

  switchBulkMode(mode) {
    const btnDev = document.getElementById("bulkTabBtnDevice");
    const btnAcc = document.getElementById("bulkTabBtnAccessory");
    const btnExcel = document.getElementById("bulkTabBtnExcel");
    const formDev = document.getElementById("bulkDeviceForm");
    const formAcc = document.getElementById("bulkAccessoryForm");
    const paneExcel = document.getElementById("bulkExcelPane");

    const activeBtnClass = "flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs font-bold bg-white text-slate-900 shadow-xs flex items-center justify-center gap-2 border border-slate-200";
    const inactiveBtnClass = "flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs font-bold text-slate-600 hover:bg-white/60 flex items-center justify-center gap-2 border border-transparent";

    if (btnDev) btnDev.className = (mode === "device") ? activeBtnClass : inactiveBtnClass;
    if (btnAcc) btnAcc.className = (mode === "accessory") ? activeBtnClass : inactiveBtnClass;
    if (btnExcel) btnExcel.className = (mode === "excel") ? activeBtnClass : inactiveBtnClass;

    if (formDev) {
      if (mode === "device") formDev.classList.remove("hidden");
      else formDev.classList.add("hidden");
    }
    if (formAcc) {
      if (mode === "accessory") formAcc.classList.remove("hidden");
      else formAcc.classList.add("hidden");
    }
    if (paneExcel) {
      if (mode === "excel") paneExcel.classList.remove("hidden");
      else paneExcel.classList.add("hidden");
    }

    lucide.createIcons();
  },

  updateBulkSerialCount() {
    const text = document.getElementById("bulkSerialsInput").value;
    const serials = text.split(/[\r\n,;]+/).map(s => s.trim()).filter(s => s.length > 0);
    const badge = document.getElementById("bulkSerialCountBadge");
    if (badge) {
      badge.textContent = `${serials.length} serials detected`;
      if (serials.length > 0) {
        badge.className = "text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-300 px-2.5 py-0.5 rounded-full";
      } else {
        badge.className = "text-xs font-bold text-sky-700 bg-sky-50 border border-sky-200 px-2.5 py-0.5 rounded-full";
      }
    }
  },

  generateSampleSerials() {
    const prefixes = ["LEN", "DL", "HP", "CN"];
    const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
    const randomStart = Math.floor(1000 + Math.random() * 8000);
    const generated = [
      `${prefix}-${randomStart}`,
      `${prefix}-${randomStart + 1}`,
      `${prefix}-${randomStart + 2}`,
      `${prefix}-${randomStart + 3}`,
      `${prefix}-${randomStart + 4}`
    ];
    document.getElementById("bulkSerialsInput").value = generated.join("\n");
    this.updateBulkSerialCount();
  },

  handleBulkDeviceSubmit(event) {
    event.preventDefault();

    const category = document.getElementById("bulkDevCategory").value;
    const brand = document.getElementById("bulkDevBrand").value.trim();
    const model = document.getElementById("bulkDevModel").value.trim();
    const cpu = (document.getElementById("bulkDevCpu")?.value || "").trim();
    const cores = (document.getElementById("bulkDevCores")?.value || "").trim();
    const ram = (document.getElementById("bulkDevRam")?.value || "").trim();
    const hardDisk = (document.getElementById("bulkDevHardDisk")?.value || "").trim();
    const extraSpecs = document.getElementById("bulkDevSpecs").value.trim();
    const location = document.getElementById("bulkDevLocation").value.trim();
    const poNumber = document.getElementById("bulkDevPO").value.trim();
    const supplier = document.getElementById("bulkDevSupplier").value.trim();
    const purchaseDate = document.getElementById("bulkDevDate").value;

    const specsParts = [];
    if (cpu) specsParts.push(cores ? `${cpu} (${cores})` : cpu);
    if (ram) specsParts.push(ram.toLowerCase().includes("ram") ? ram : `${ram} RAM`);
    if (hardDisk) specsParts.push(hardDisk);
    if (extraSpecs) specsParts.push(extraSpecs);
    const specs = specsParts.join(" • ") || extraSpecs || `${brand} ${model}`;

    const rawSerials = document.getElementById("bulkSerialsInput").value;
    const serialNumbers = rawSerials.split(/[\r\n,;]+/).map(s => s.trim()).filter(s => s.length > 0);

    if (serialNumbers.length === 0) {
      alert("Please enter or paste at least one serial number.");
      return;
    }

    try {
      const created = Store.addBulkDevices({
        category,
        brand,
        model,
        specs,
        processor: cpu,
        cores,
        ram,
        hardDisk,
        location,
        purchaseDate,
        poNumber,
        supplier,
        serialNumbers
      });

      this.closeBulkStockModal();
      document.getElementById("bulkDeviceForm").reset();
      this.updateBulkSerialCount();
      this.showToast(`Successfully received ${created.length} new ${brand} ${model} devices into stock!`);
      this.renderAll();
      this.switchTab("stock");
    } catch (err) {
      alert("Bulk intake error: " + err.message);
    }
  },

  handleBulkAccessorySubmit(event) {
    event.preventDefault();

    const poNumber = document.getElementById("bulkAccPO").value.trim();
    const supplier = document.getElementById("bulkAccSupplier").value.trim();

    const inputs = document.querySelectorAll(".bulk-acc-input");
    const updates = [];

    inputs.forEach(input => {
      const qty = parseInt(input.value, 10) || 0;
      if (qty > 0) {
        updates.push({
          id: input.dataset.accId,
          quantityAdded: qty
        });
      }
    });

    if (updates.length === 0) {
      alert("Please enter a positive restock quantity for at least one item.");
      return;
    }

    try {
      Store.bulkRestockAccessories(updates, { poNumber, supplier });
      this.closeBulkStockModal();
      this.showToast(`Restocked ${updates.length} accessory items successfully!`);
      this.renderAll();
      this.switchTab("stock");
    } catch (err) {
      alert("Restock error: " + err.message);
    }
  },

  // -------------------------------------------------------------
  // EXCEL / CSV TEMPLATES & BULK IMPORT
  // -------------------------------------------------------------
  downloadHardwareTemplate() {
    const csv = Store.downloadDevicesTemplate();
    this.downloadFile(csv, "Template_Hardware_Devices.csv", "text/csv;charset=utf-8;");
    this.showToast("Hardware Devices template downloaded (.csv)");
  },

  downloadAccessoriesTemplate() {
    const csv = Store.downloadAccessoriesTemplate();
    this.downloadFile(csv, "Template_Accessories_Toners.csv", "text/csv;charset=utf-8;");
    this.showToast("Accessories & Toners template downloaded (.csv)");
  },

  handleCsvTargetChange() {
    const target = document.querySelector('input[name="csvTargetType"]:checked')?.value || "hardware";
    this.parsedCsvTarget = target;
    if (this.rawCsvText) {
      this.renderCsvPreview();
    }
  },

  handleCsvFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    const label = document.getElementById("bulkCsvFileLabel");
    if (label) {
      label.textContent = `Selected: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      this.rawCsvText = e.target.result;
      this.renderCsvPreview();
    };
    reader.readAsText(file);
  },

  renderCsvPreview() {
    if (!this.rawCsvText) return;
    const target = document.querySelector('input[name="csvTargetType"]:checked')?.value || "hardware";
    this.parsedCsvTarget = target;

    try {
      const rows = Store.parseCSV(this.rawCsvText);
      if (rows.length === 0) {
        alert("The selected file is empty or missing valid headers.");
        return;
      }

      this.parsedCsvRows = rows;
      const container = document.getElementById("bulkCsvPreviewContainer");
      const thead = document.getElementById("bulkCsvPreviewHead");
      const tbody = document.getElementById("bulkCsvPreviewBody");
      const title = document.getElementById("bulkCsvPreviewTitle");
      const badge = document.getElementById("bulkCsvRowCountBadge");

      title.textContent = target === "hardware" ? "Previewing Hardware Import" : "Previewing Accessories Restock";
      badge.textContent = `${rows.length} rows ready`;

      if (target === "hardware") {
        thead.innerHTML = `
          <tr>
            <th class="py-1.5 px-2.5">Category</th>
            <th class="py-1.5 px-2.5">Brand & Model</th>
            <th class="py-1.5 px-2.5">Serial #</th>
            <th class="py-1.5 px-2.5">Specs</th>
            <th class="py-1.5 px-2.5">Location</th>
            <th class="py-1.5 px-2.5">PO / Supplier</th>
          </tr>
        `;
        tbody.innerHTML = rows.slice(0, 10).map(r => `
          <tr class="hover:bg-slate-50">
            <td class="py-1.5 px-2.5 font-medium">${r.category || "Laptop"}</td>
            <td class="py-1.5 px-2.5 font-bold text-slate-800">${r.brand || ""} ${r.model || ""}</td>
            <td class="py-1.5 px-2.5 font-mono text-indigo-700 font-bold">${r.serialnumber || "-"}</td>
            <td class="py-1.5 px-2.5 text-slate-500">${r.specs || "-"}</td>
            <td class="py-1.5 px-2.5 text-slate-500">${r.location || "IT Storage"}</td>
            <td class="py-1.5 px-2.5 text-slate-400 text-[11px]">${r.ponumber || r.supplier || "-"}</td>
          </tr>
        `).join("");
      } else {
        thead.innerHTML = `
          <tr>
            <th class="py-1.5 px-2.5">Category</th>
            <th class="py-1.5 px-2.5">Item Name</th>
            <th class="py-1.5 px-2.5">Brand</th>
            <th class="py-1.5 px-2.5 text-center">+ Qty</th>
            <th class="py-1.5 px-2.5">Min Alert</th>
            <th class="py-1.5 px-2.5">Location</th>
          </tr>
        `;
        tbody.innerHTML = rows.slice(0, 10).map(r => `
          <tr class="hover:bg-slate-50">
            <td class="py-1.5 px-2.5 font-medium">${r.category || "Cable"}</td>
            <td class="py-1.5 px-2.5 font-bold text-slate-800">${r.name || "-"}</td>
            <td class="py-1.5 px-2.5 text-slate-600">${r.brand || "-"}</td>
            <td class="py-1.5 px-2.5 text-center font-bold text-emerald-600">+${r.quantityadded || r.quantity || r.stock || 0}</td>
            <td class="py-1.5 px-2.5 text-slate-500">${r.minthreshold || 3}</td>
            <td class="py-1.5 px-2.5 text-slate-500">${r.location || "IT Storage"}</td>
          </tr>
        `).join("");
      }

      if (rows.length > 10) {
        tbody.innerHTML += `
          <tr>
            <td colspan="6" class="py-1.5 text-center text-xs text-slate-400 italic bg-slate-50">
              ... and ${rows.length - 10} more rows
            </td>
          </tr>
        `;
      }

      container.classList.remove("hidden");
      lucide.createIcons();
    } catch (err) {
      alert("Error parsing CSV file: " + err.message);
    }
  },

  cancelCsvPreview() {
    this.rawCsvText = "";
    this.parsedCsvRows = null;
    const fileInput = document.getElementById("bulkCsvFileInput");
    if (fileInput) fileInput.value = "";
    const label = document.getElementById("bulkCsvFileLabel");
    if (label) label.textContent = "Click or Drag & Drop your completed CSV / Excel file here";
    const container = document.getElementById("bulkCsvPreviewContainer");
    if (container) container.classList.add("hidden");
  },

  confirmCsvImport() {
    if (!this.rawCsvText) {
      alert("Please select a valid CSV file first.");
      return;
    }

    const target = this.parsedCsvTarget || "hardware";
    try {
      if (target === "hardware") {
        const imported = Store.importBulkDevicesCSV(this.rawCsvText);
        this.showToast(`Successfully imported ${imported.length} new hardware devices into stock!`);
      } else {
        const result = Store.importBulkAccessoriesCSV(this.rawCsvText);
        this.showToast(`Successfully added ${result.totalUnitsAdded} accessory units to stock!`);
      }

      this.cancelCsvPreview();
      this.closeBulkStockModal();
      this.renderAll();
      this.switchTab("stock");
    } catch (err) {
      alert("Import failed: " + err.message);
    }
  },

  // -------------------------------------------------------------
  // HARDWARE DEVICES TAB
  // -------------------------------------------------------------
  renderDevices() {
    const search = (document.getElementById("deviceSearchInput")?.value || "").toLowerCase().trim();
    const catFilter = document.getElementById("deviceCategoryFilter")?.value || "ALL";
    const statusFilter = document.getElementById("deviceStatusFilter")?.value || "ALL";

    let devices = Store.getDevices();

    if (catFilter !== "ALL") {
      devices = devices.filter(d => d.category === catFilter);
    }
    if (statusFilter !== "ALL") {
      devices = devices.filter(d => d.status === statusFilter);
    }
    if (search) {
      devices = devices.filter(d => 
        (d.name && d.name.toLowerCase().includes(search)) ||
        (d.serialNumber && d.serialNumber.toLowerCase().includes(search)) ||
        (d.assetTag && d.assetTag.toLowerCase().includes(search)) ||
        (d.assignedTo && (
          d.assignedTo.name.toLowerCase().includes(search) ||
          d.assignedTo.employeeId.toLowerCase().includes(search) ||
          d.assignedTo.department.toLowerCase().includes(search)
        ))
      );
    }

    const tbody = document.getElementById("devicesTableBody");
    if (devices.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">No hardware assets match the search criteria.</td></tr>`;
      return;
    }

    tbody.innerHTML = devices.map(d => {
      let badgeClass = "badge-available";
      if (d.status === "Assigned") badgeClass = "badge-assigned";
      if (d.status === "In Maintenance") badgeClass = "badge-maintenance";
      if (d.status === "Retired") badgeClass = "badge-retired";

      let custodyInfo = `<span class="text-slate-400 italic">In IT Storage (${d.location || 'HQ'})</span>`;
      if (d.status === "Assigned" && d.assignedTo) {
        custodyInfo = `
          <div>
            <span class="font-semibold text-slate-800">${d.assignedTo.name}</span>
            <span class="text-xs text-slate-500 font-mono">(${d.assignedTo.employeeId})</span>
            <div class="text-[11px] text-slate-500">${d.assignedTo.department} &bull; ${d.assignedTo.location}</div>
          </div>
        `;
      }

      return `
        <tr class="hover:bg-slate-50/80 transition-colors border-b border-slate-100">
          <td class="py-2 px-3 font-mono font-bold text-xs text-slate-700">${d.assetTag}</td>
          <td class="py-2 px-3">
            <div class="font-bold text-slate-800 text-xs sm:text-sm">${d.name}</div>
            <div class="text-[11px] text-slate-500 truncate max-w-xs mb-1">${d.specs || d.brand}</div>
            <div class="flex flex-wrap items-center gap-1">
              ${d.processor || d.cores ? `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200"><i data-lucide="cpu" class="w-2.5 h-2.5"></i> ${d.processor || ''}${d.cores ? ' (' + d.cores + ')' : ''}</span>` : ''}
              ${d.ram ? `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-200"><i data-lucide="memory-stick" class="w-2.5 h-2.5"></i> ${d.ram}</span>` : ''}
              ${d.hardDisk ? `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200"><i data-lucide="hard-drive" class="w-2.5 h-2.5"></i> ${d.hardDisk}</span>` : ''}
            </div>
          </td>
          <td class="py-2 px-2.5">
            <span class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 whitespace-nowrap">
              ${d.category}
            </span>
          </td>
          <td class="py-2 px-2.5 font-mono text-xs font-semibold text-slate-800">${d.serialNumber}</td>
          <td class="py-2 px-2.5">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${badgeClass}">
              ${d.status}
            </span>
          </td>
          <td class="py-2 px-3 text-xs">${custodyInfo}</td>
          <td class="py-2 px-3 text-right whitespace-nowrap">
            ${d.status === "Available" ? `
              <button onclick="App.openAssignTab('${d.id}')" title="Assign to Employee" class="px-2 py-1 text-xs font-semibold rounded bg-sky-50 text-sky-700 hover:bg-sky-100 mr-1">
                Assign
              </button>
            ` : ""}
            <button onclick="App.openLifecycleModal('${d.id}')" title="Trace Life Cycle & Custody Journey" class="p-1 text-slate-400 hover:text-indigo-600 inline-block mr-0.5">
              <i data-lucide="git-commit" class="w-3.5 h-3.5"></i>
            </button>
            <button onclick="App.openQrLabelModal('${d.id}')" title="Print QR Sticker Label" class="p-1 text-slate-400 hover:text-sky-600 inline-block mr-0.5">
              <i data-lucide="qr-code" class="w-3.5 h-3.5"></i>
            </button>
            <button onclick="App.openEditDeviceModal('${d.id}')" title="Edit Specs" class="p-1 text-slate-400 hover:text-slate-700 inline-block">
              <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
            </button>
            ${d.status !== "Assigned" ? `
              <button onclick="App.deleteDevice('${d.id}')" title="Delete Device" class="p-1 text-slate-400 hover:text-rose-600 inline-block">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            ` : ""}
          </td>
        </tr>
      `;
    }).join("");

    lucide.createIcons();
  },

  // -------------------------------------------------------------
  // ACCESSORIES & TONERS TAB
  // -------------------------------------------------------------
  renderAccessories() {
    const filter = document.getElementById("accCategoryFilter")?.value || "ALL";
    let accessories = Store.getAccessories();

    if (filter !== "ALL") {
      accessories = accessories.filter(a => a.category === filter);
    }

    const grid = document.getElementById("accessoriesGrid");
    if (accessories.length === 0) {
      grid.innerHTML = `<div class="col-span-3 text-center py-10 text-slate-400">No accessories or toners found.</div>`;
      return;
    }

    grid.innerHTML = accessories.map(item => {
      const isLowStock = item.stock <= item.minThreshold;
      return `
        <div class="bg-white p-5 rounded-xl border ${isLowStock ? 'border-amber-300 ring-1 ring-amber-300/50' : 'border-slate-200'} shadow-sm flex flex-col justify-between">
          <div>
            <div class="flex items-start justify-between gap-2 mb-2">
              <span class="text-xs uppercase font-bold tracking-wider px-2 py-0.5 rounded ${isLowStock ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'}">
                ${item.category}
              </span>
              <span class="text-xs text-slate-400 font-mono">${item.location || 'Storage'}</span>
            </div>

            <h4 class="text-sm font-bold text-slate-800 leading-snug">${item.name}</h4>
            <p class="text-xs text-slate-500 mt-1">${item.connectivity || item.description || item.model}</p>
          </div>

          <div class="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
            <div>
              <div class="text-2xl font-black ${isLowStock ? 'text-amber-600' : 'text-slate-800'}">
                ${item.stock} <span class="text-xs font-normal text-slate-500">in stock</span>
              </div>
              <p class="text-[11px] text-slate-400">Alert threshold: &le; ${item.minThreshold}</p>
            </div>

            <div class="flex items-center gap-1.5">
              <button onclick="App.openStockAdjustModal('${item.id}', -1)" title="Deduct stock" class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-base transition">
                -
              </button>
              <button onclick="App.openStockAdjustModal('${item.id}', 1)" title="Add new stock" class="w-8 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-base transition">
                +
              </button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    lucide.createIcons();
  },

  // -------------------------------------------------------------
  // ASSIGN EQUIPMENT MODULE (CHECK-OUT)
  // -------------------------------------------------------------
  populateAssignForm() {
    // 1. Populate Device Dropdown with available devices
    const deviceSelect = document.getElementById("asgDeviceId");
    const availableDevices = Store.getAvailableDevices();

    if (availableDevices.length === 0) {
      deviceSelect.innerHTML = `<option value="">-- No Devices Currently Available in Stock --</option>`;
      document.getElementById("asgDevicePreview").classList.add("hidden");
    } else {
      deviceSelect.innerHTML = `
        <option value="">-- Select Hardware Asset to Assign --</option>
        ${availableDevices.map(d => `
          <option value="${d.id}">[${d.category}] ${d.name} &bull; S/N: ${d.serialNumber} (${d.assetTag})</option>
        `).join("")}
      `;
    }

    // 2. Populate Accessories Multi-select Section
    const accessories = Store.getAccessories();
    const list = document.getElementById("asgAccessoriesList");

    if (accessories.length === 0) {
      list.innerHTML = `<p class="text-xs text-slate-400">No accessories registered in system.</p>`;
      return;
    }

    list.innerHTML = accessories.map(acc => {
      const outOfStock = acc.stock <= 0;
      return `
        <div class="flex items-center justify-between p-3 rounded-lg border ${outOfStock ? 'bg-slate-50 border-slate-200 opacity-60' : 'bg-white border-slate-200 hover:border-sky-300'} transition">
          <div class="flex items-center gap-3">
            <input type="checkbox" id="accCheck_${acc.id}" value="${acc.id}" ${outOfStock ? 'disabled' : ''} onchange="App.handleAccessoryCheckToggle('${acc.id}')" class="w-4 h-4 text-sky-600 rounded cursor-pointer acc-checkbox">
            <div>
              <label for="accCheck_${acc.id}" class="text-xs font-bold text-slate-800 cursor-pointer block">${acc.name}</label>
              <div class="text-[11px] text-slate-500">
                ${acc.category} &bull; ${acc.connectivity || acc.description || ''} &bull; 
                <span class="${acc.stock <= acc.minThreshold ? 'text-amber-600 font-semibold' : 'text-slate-500'}">Available: ${acc.stock}</span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <span class="text-xs text-slate-500 font-medium">Qty:</span>
            <input type="number" id="accQty_${acc.id}" min="1" max="${acc.stock}" value="1" disabled class="w-16 px-2 py-1 text-xs border border-slate-300 rounded font-bold text-center bg-slate-50 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-500">
          </div>
        </div>
      `;
    }).join("");
  },

  handleDeviceSelectionChange() {
    const select = document.getElementById("asgDeviceId");
    const preview = document.getElementById("asgDevicePreview");
    const devId = select.value;

    if (!devId) {
      preview.classList.add("hidden");
      return;
    }

    const device = Store.getDeviceById(devId);
    if (device) {
      document.getElementById("prevDevName").textContent = `${device.brand} ${device.name} (${device.category})`;
      document.getElementById("prevDevSpecs").textContent = device.specs || "Standard configuration";
      document.getElementById("prevDevSN").textContent = `S/N: ${device.serialNumber}`;
      preview.classList.remove("hidden");
    }
  },

  handleAccessoryCheckToggle(accId) {
    const check = document.getElementById(`accCheck_${accId}`);
    const qtyInput = document.getElementById(`accQty_${accId}`);
    if (check.checked) {
      qtyInput.disabled = false;
      qtyInput.classList.remove("bg-slate-50");
    } else {
      qtyInput.disabled = true;
      qtyInput.classList.add("bg-slate-50");
      qtyInput.value = 1;
    }
  },

  handleAssignmentSubmit(event) {
    event.preventDefault();

    const empId = document.getElementById("asgEmpId").value.trim();
    const empName = document.getElementById("asgEmpName").value.trim();
    const empPosition = document.getElementById("asgEmpPosition").value.trim();
    const empDept = document.getElementById("asgEmpDept").value;
    const empLocation = document.getElementById("asgEmpLocation").value.trim();
    const empEmail = document.getElementById("asgEmpEmail").value.trim();

    const deviceId = document.getElementById("asgDeviceId").value;
    if (!deviceId) {
      alert("Please select a hardware device to assign.");
      return;
    }

    // Collect checked accessories
    const selectedAccessories = [];
    document.querySelectorAll(".acc-checkbox:checked").forEach(checkbox => {
      const accId = checkbox.value;
      const qtyInput = document.getElementById(`accQty_${accId}`);
      const qty = parseInt(qtyInput.value, 10) || 1;
      selectedAccessories.push({ id: accId, quantity: qty });
    });

    const dateAssigned = document.getElementById("asgDate").value;
    const officer = document.getElementById("asgOfficer").value.trim();
    const notes = document.getElementById("asgNotes").value.trim();

    // Capture digital signatures if drawn
    const empSig = this.getSignatureData("asgEmployee");
    const officerSig = this.getSignatureData("asgOfficer");

    try {
      const newAssignment = Store.createAssignment({
        employee: {
          id: empId,
          name: empName,
          position: empPosition,
          department: empDept,
          location: empLocation,
          email: empEmail
        },
        deviceId: deviceId,
        selectedAccessories: selectedAccessories,
        helpdeskOfficer: officer,
        handoverNotes: notes,
        dateAssigned: dateAssigned,
        signatures: {
          employee: empSig,
          officer: officerSig
        }
      });

      this.showToast(`Equipment assigned to ${empName} successfully!`);
      this.resetAssignmentForm();
      this.renderAll();

      // Immediately launch the official printable custody voucher with digital signatures
      this.openReceiptModal(newAssignment.id);
    } catch (err) {
      alert("Assignment failed: " + err.message);
    }
  },

  resetAssignmentForm() {
    document.getElementById("assignmentForm").reset();
    document.getElementById("asgDate").value = new Date().toISOString().split("T")[0];
    this.syncOfficerField();
    this.clearSignature("asgEmployee");
    this.clearSignature("asgOfficer");
    document.getElementById("asgDevicePreview").classList.add("hidden");
    document.querySelectorAll(".acc-checkbox").forEach(chk => {
      chk.checked = false;
      const qtyInput = document.getElementById(`accQty_${chk.value}`);
      if (qtyInput) {
        qtyInput.disabled = true;
        qtyInput.value = 1;
      }
    });
  },

  // -------------------------------------------------------------
  // ACTIVE CUSTODY & RETURNS TAB
  // -------------------------------------------------------------
  renderCustody() {
    const search = (document.getElementById("custodySearchInput")?.value || "").toLowerCase().trim();
    const statusFilter = document.getElementById("custodyStatusFilter")?.value || "Active";

    let assignments = Store.getAssignments();

    if (statusFilter !== "ALL") {
      assignments = assignments.filter(a => a.status === statusFilter);
    }

    if (search) {
      assignments = assignments.filter(a => 
        a.custodyNumber.toLowerCase().includes(search) ||
        a.employee.name.toLowerCase().includes(search) ||
        a.employee.id.toLowerCase().includes(search) ||
        a.employee.department.toLowerCase().includes(search) ||
        a.device.name.toLowerCase().includes(search) ||
        a.device.serialNumber.toLowerCase().includes(search)
      );
    }

    const tbody = document.getElementById("custodyTableBody");
    if (assignments.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">No custody records found.</td></tr>`;
      return;
    }

    tbody.innerHTML = assignments.map(asg => {
      const accessoriesBadge = (asg.accessories && asg.accessories.length > 0)
        ? asg.accessories.map(a => `<span class="inline-block text-[11px] bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded mb-1 mr-1 font-medium">${a.quantity}x ${a.name}</span>`).join("")
        : `<span class="text-slate-400 text-xs">None</span>`;

      const isActive = asg.status === "Active";

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-2 px-3 font-mono font-bold text-xs text-sky-700 whitespace-nowrap">${asg.custodyNumber}</td>
          <td class="py-2 px-3">
            <div class="font-bold text-slate-800 text-xs sm:text-sm">${asg.employee.name}</div>
            <div class="text-[11px] text-slate-500 font-mono">${asg.employee.id} &bull; ${asg.employee.position}</div>
            <div class="text-[10px] text-slate-400">${asg.employee.department} &bull; ${asg.employee.location}</div>
          </td>
          <td class="py-2 px-3">
            <div class="font-semibold text-slate-800 text-xs sm:text-sm">${asg.device.name}</div>
            <div class="text-[11px] font-mono text-slate-500">S/N: ${asg.device.serialNumber}</div>
            <div class="text-[10px] text-slate-400">${asg.device.assetTag}</div>
          </td>
          <td class="py-2 px-2.5 max-w-xs">${accessoriesBadge}</td>
          <td class="py-2 px-2.5 text-xs text-slate-600 whitespace-nowrap">${asg.dateAssigned}</td>
          <td class="py-2 px-2.5">
            <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${isActive ? 'badge-assigned' : 'badge-retired'}">
              ${asg.status}
            </span>
          </td>
          <td class="py-2 px-3 text-right whitespace-nowrap space-x-1">
            <button onclick="App.openReceiptModal('${asg.id}')" title="Print Handover Form" class="p-1.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium inline-flex items-center gap-1">
              <i data-lucide="printer" class="w-3.5 h-3.5"></i>
              <span>Voucher</span>
            </button>
            ${isActive ? `
              <button onclick="App.openReturnModal('${asg.id}')" title="Return Equipment & Offboarding Clearance" class="px-2 py-1.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold inline-flex items-center gap-1">
                <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                <span>Return</span>
              </button>
            ` : `
              <button onclick="App.openClearanceModal('${asg.id}')" title="Print Offboarding Clearance Certificate" class="px-2 py-1.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold inline-flex items-center gap-1">
                <i data-lucide="file-check-2" class="w-3.5 h-3.5"></i>
                <span>Clearance</span>
              </button>
            `}
          </td>
        </tr>
      `;
    }).join("");

    lucide.createIcons();
  },

  // -------------------------------------------------------------
  // EMPLOYEE EXIT & ITEM-BY-ITEM RETURN CLEARANCE MODAL
  // -------------------------------------------------------------
  openReturnModal(assignmentId) {
    const asg = Store.getAssignmentById(assignmentId);
    if (!asg) return;

    document.getElementById("returnAsgId").value = asg.id;
    document.getElementById("returnVoucherRef").textContent = `Voucher: ${asg.custodyNumber || asg.id}`;
    document.getElementById("returnEmpName").textContent = asg.employee.name;
    document.getElementById("returnEmpId").textContent = asg.employee.id;
    document.getElementById("returnEmpDept").textContent = asg.employee.department;
    document.getElementById("returnOriginalDate").textContent = asg.dateAssigned;

    // Primary Device setup
    const devCheck = document.getElementById("returnDevCheck");
    if (devCheck) devCheck.checked = true;
    document.getElementById("returnDevTitle").textContent = `${asg.device.name} (${asg.device.category})`;
    document.getElementById("returnDevSN").textContent = `S/N: ${asg.device.serialNumber} • Asset Tag: ${asg.device.assetTag}`;
    const devCondSelect = document.getElementById("returnDevCondition");
    if (devCondSelect) {
      devCondSelect.value = "Good";
      devCondSelect.disabled = false;
    }

    // Populate dynamic accessories checklist
    const accTbody = document.getElementById("returnAccessoriesChecklistBody");
    if (!asg.accessories || asg.accessories.length === 0) {
      accTbody.innerHTML = `
        <tr>
          <td colspan="6" class="py-4 text-center text-slate-400 italic text-xs">
            No additional accessories or cables were attached to this assignment.
          </td>
        </tr>
      `;
    } else {
      accTbody.innerHTML = asg.accessories.map(acc => `
        <tr class="hover:bg-slate-50 transition" id="retAccRow_${acc.id}">
          <td class="py-2.5 px-3 text-center">
            <input type="checkbox" checked id="retAccCheck_${acc.id}" onchange="App.handleReturnAccessoryToggle('${acc.id}', ${acc.quantity})" class="w-4 h-4 text-emerald-600 rounded">
          </td>
          <td class="py-2.5 px-3">
            <div class="font-bold text-slate-800">${acc.name}</div>
            <div class="text-[10px] text-slate-500 font-mono">${acc.category || "Peripheral"} • ${acc.connectivity || ""}</div>
          </td>
          <td class="py-2.5 px-3 text-center font-bold text-slate-700">${acc.quantity}</td>
          <td class="py-2.5 px-3 text-center">
            <input type="number" id="retAccQty_${acc.id}" min="0" max="${acc.quantity}" value="${acc.quantity}" 
              oninput="App.handleReturnAccessoryQtyChange('${acc.id}', ${acc.quantity})"
              class="w-16 px-2 py-1 text-center font-bold border border-slate-300 rounded text-xs focus:ring-1 focus:ring-emerald-500">
          </td>
          <td class="py-2.5 px-3">
            <select id="retAccCond_${acc.id}" onchange="App.handleReturnAccessoryCondChange('${acc.id}')" class="px-2 py-1 text-xs border border-slate-300 rounded bg-white font-medium">
              <option value="Good">Good / Working</option>
              <option value="Damaged">Damaged / Defective</option>
              <option value="Lost">Lost / Missing</option>
            </select>
          </td>
          <td class="py-2.5 px-3 text-center">
            <input type="checkbox" checked id="retAccRestock_${acc.id}" class="w-4 h-4 text-emerald-600 rounded" title="Restock to inventory">
          </td>
        </tr>
      `).join("");
    }

    // Clearance Date & Officer
    const dateInput = document.getElementById("returnClearanceDate");
    if (dateInput) dateInput.value = new Date().toISOString().split("T")[0];

    const officerInput = document.getElementById("returnClearanceOfficer");
    const currentUser = Store.getCurrentUser();
    if (officerInput) {
      officerInput.value = currentUser ? `${currentUser.fullName} (${currentUser.title || currentUser.role})` : "IT Support Specialist";
    }

    const notesInput = document.getElementById("returnClearanceNotes");
    if (notesInput) notesInput.value = "";

    document.getElementById("returnModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeReturnModal() {
    document.getElementById("returnModal").classList.add("hidden");
  },

  handleReturnDeviceToggle() {
    const isChecked = document.getElementById("returnDevCheck")?.checked;
    const condSelect = document.getElementById("returnDevCondition");
    if (condSelect) {
      if (isChecked) {
        condSelect.disabled = false;
        condSelect.value = "Good";
      } else {
        condSelect.value = "Lost";
        condSelect.disabled = true;
      }
    }
  },

  handleReturnAccessoryToggle(accId, maxQty) {
    const check = document.getElementById(`retAccCheck_${accId}`);
    const qtyInput = document.getElementById(`retAccQty_${accId}`);
    const condSelect = document.getElementById(`retAccCond_${accId}`);
    const restockCheck = document.getElementById(`retAccRestock_${accId}`);

    if (check.checked) {
      qtyInput.disabled = false;
      qtyInput.value = maxQty;
      condSelect.value = "Good";
      restockCheck.checked = true;
    } else {
      qtyInput.disabled = true;
      qtyInput.value = 0;
      condSelect.value = "Lost";
      restockCheck.checked = false;
    }
  },

  handleReturnAccessoryCondChange(accId) {
    const cond = document.getElementById(`retAccCond_${accId}`)?.value;
    const restockCheck = document.getElementById(`retAccRestock_${accId}`);
    if (restockCheck) {
      // Only items returned in Good condition can be restocked into active inventory
      restockCheck.checked = (cond === "Good");
    }
  },

  handleReturnAccessoryQtyChange(accId, maxQty) {
    const qtyInput = document.getElementById(`retAccQty_${accId}`);
    const restockCheck = document.getElementById(`retAccRestock_${accId}`);
    const condSelect = document.getElementById(`retAccCond_${accId}`);
    const val = parseInt(qtyInput.value, 10) || 0;

    if (val <= 0) {
      if (restockCheck) restockCheck.checked = false;
      if (condSelect && condSelect.value === "Good") condSelect.value = "Lost";
    } else {
      if (condSelect && condSelect.value === "Lost") condSelect.value = "Good";
      if (restockCheck && condSelect.value === "Good") restockCheck.checked = true;
    }
  },

  handleItemizedReturnSubmit(event) {
    event.preventDefault();

    const asgId = document.getElementById("returnAsgId").value;
    const asg = Store.getAssignmentById(asgId);
    if (!asg) {
      alert("Custody assignment record not found.");
      return;
    }

    const primaryDeviceReturned = document.getElementById("returnDevCheck")?.checked ?? true;
    const primaryDeviceCondition = document.getElementById("returnDevCondition")?.value || "Good";
    const returnDate = document.getElementById("returnClearanceDate")?.value || new Date().toISOString().split("T")[0];
    const returnOfficer = document.getElementById("returnClearanceOfficer")?.value || "";
    const returnNotes = document.getElementById("returnClearanceNotes")?.value || "";

    // Collect accessory clearance statuses
    const returnedAccessories = (asg.accessories || []).map(acc => {
      const isChecked = document.getElementById(`retAccCheck_${acc.id}`)?.checked;
      const qty = parseInt(document.getElementById(`retAccQty_${acc.id}`)?.value, 10) || 0;
      const condition = document.getElementById(`retAccCond_${acc.id}`)?.value || "Good";
      const restock = document.getElementById(`retAccRestock_${acc.id}`)?.checked || false;

      return {
        id: acc.id,
        name: acc.name,
        quantityOriginallyIssued: acc.quantity,
        quantityReturned: isChecked ? qty : 0,
        condition: condition,
        restock: restock && qty > 0 && condition === "Good"
      };
    });

    // Capture clearance signatures
    const empSig = this.getSignatureData("retEmployee");
    const officerSig = this.getSignatureData("retOfficer");

    try {
      const clearedAsg = Store.processItemizedReturn(asgId, {
        primaryDeviceReturned,
        primaryDeviceCondition,
        returnedAccessories,
        returnDate,
        returnNotes,
        receivingOfficer: returnOfficer,
        signatures: {
          employee: empSig,
          officer: officerSig
        }
      });

      this.closeReturnModal();
      this.showToast(`Offboarding clearance complete for ${asg.employee.name}. Inventory restocked!`);
      this.renderAll();

      // Immediately launch the printable IT Clearance Certificate
      this.openClearanceModal(clearedAsg.id);
    } catch (err) {
      alert("Clearance failed: " + err.message);
    }
  },

  // -------------------------------------------------------------
  // PRINTABLE CLEARANCE / OFFBOARDING DISCHARGE CERTIFICATE MODAL
  // -------------------------------------------------------------
  openClearanceModal(assignmentId) {
    const asg = Store.getAssignmentById(assignmentId);
    if (!asg) return;

    const clr = asg.clearanceDetails || {};

    document.getElementById("clrVoucherNo").textContent = clr.clearanceVoucherNumber || `CLR-${asg.id}`;
    document.getElementById("clrDate").textContent = clr.returnDate || asg.returnDate || new Date().toISOString().split("T")[0];

    // Departing Employee
    document.getElementById("clrEmpName").textContent = asg.employee.name;
    document.getElementById("clrEmpId").textContent = asg.employee.id;
    document.getElementById("clrEmpDept").textContent = asg.employee.department;
    document.getElementById("clrEmpPos").innerHTML = `${asg.employee.position} &bull; ${asg.employee.location}`;

    // Primary Hardware Return
    document.getElementById("clrDeviceName").textContent = `${asg.device.name} (${asg.device.category})`;
    document.getElementById("clrDeviceSN").textContent = asg.device.serialNumber;
    document.getElementById("clrAssetTag").textContent = asg.device.assetTag || "-";

    const condEl = document.getElementById("clrDeviceCondition");
    const condVal = clr.primaryDeviceCondition || asg.returnCondition || "Good";
    condEl.textContent = condVal;
    if (condVal === "Good") {
      condEl.className = "py-2 px-3 font-bold text-emerald-700";
    } else if (condVal === "Lost") {
      condEl.className = "py-2 px-3 font-bold text-rose-700";
    } else {
      condEl.className = "py-2 px-3 font-bold text-amber-700";
    }

    const nextStatusEl = document.getElementById("clrDeviceNextStatus");
    nextStatusEl.textContent = clr.primaryDeviceNextStatus || (condVal === "Good" ? "Returned to Available Stock" : "In Maintenance / Scrapped");

    // Accessories & Consumables Table
    const accTbody = document.getElementById("clrAccessoriesBody");
    const accList = clr.accessoriesClearance || (asg.accessories || []).map(a => ({
      name: a.name,
      quantityOriginallyIssued: a.quantity,
      quantityReturned: a.quantity,
      condition: "Good",
      restockedToInventory: true
    }));

    if (!accList || accList.length === 0) {
      accTbody.innerHTML = `<tr><td colspan="5" class="py-2 px-3 text-center text-slate-400 italic">No additional accessories or cables issued with this asset.</td></tr>`;
    } else {
      accTbody.innerHTML = accList.map(a => `
        <tr class="border-b border-slate-200">
          <td class="py-1.5 px-3 font-semibold text-slate-800">${a.name}</td>
          <td class="py-1.5 px-3 text-center text-slate-600 font-bold">${a.quantityOriginallyIssued}</td>
          <td class="py-1.5 px-3 text-center font-bold ${a.quantityReturned < a.quantityOriginallyIssued ? 'text-rose-600' : 'text-slate-900'}">${a.quantityReturned}</td>
          <td class="py-1.5 px-3 font-semibold ${a.condition === 'Good' ? 'text-emerald-700' : (a.condition === 'Lost' ? 'text-rose-700' : 'text-amber-700')}">${a.condition}</td>
          <td class="py-1.5 px-3 text-center">
            ${a.restockedToInventory
              ? `<span class="inline-flex items-center text-[10px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300">Yes (+${a.quantityReturned})</span>`
              : `<span class="text-[10px] font-semibold text-slate-400">No</span>`}
          </td>
        </tr>
      `).join("");
    }

    // Officer signature
    const officer = clr.receivingOfficer || asg.helpdeskOfficer || Store.getCurrentUser()?.fullName || "IT Administrator";
    document.getElementById("clrOfficerSignature").textContent = `Verified & Signed by ${officer}`;
    document.getElementById("clrOfficerDate").textContent = clr.returnDate || asg.returnDate || new Date().toISOString().split("T")[0];

    // Digital signature rendering for Clearance Certificate
    const sigs = clr.signatures || asg.signatures || {};
    const empSigImg = document.getElementById("clrEmpSignatureImg");
    const empSigPlace = document.getElementById("clrEmpSignaturePlaceholder");
    const empSignDate = document.getElementById("clrEmpSignDate");
    if (empSignDate) empSignDate.textContent = clr.returnDate || asg.returnDate || new Date().toISOString().split("T")[0];
    if (empSigImg) {
      if (sigs.employee) {
        empSigImg.src = sigs.employee;
        empSigImg.classList.remove("hidden");
        if (empSigPlace) empSigPlace.classList.add("hidden");
      } else {
        empSigImg.classList.add("hidden");
        if (empSigPlace) empSigPlace.classList.remove("hidden");
      }
    }

    const offSigImg = document.getElementById("clrOfficerSignatureImg");
    const offSigText = document.getElementById("clrOfficerSignatureText");
    if (offSigImg) {
      if (sigs.officer) {
        offSigImg.src = sigs.officer;
        offSigImg.classList.remove("hidden");
        if (offSigText) offSigText.classList.add("hidden");
      } else {
        offSigImg.classList.add("hidden");
        if (offSigText) offSigText.classList.remove("hidden");
      }
    }

    document.getElementById("clearanceModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeClearanceModal() {
    document.getElementById("clearanceModal").classList.add("hidden");
  },

  // -------------------------------------------------------------
  // PRINTABLE HANDOVER RECEIPT / CUSTODY MODAL
  // -------------------------------------------------------------
  openReceiptModal(assignmentId) {
    const asg = Store.getAssignmentById(assignmentId);
    if (!asg) return;

    document.getElementById("rcptCustodyNo").textContent = asg.custodyNumber || asg.id;
    document.getElementById("rcptIssueDate").textContent = asg.dateAssigned;

    // Employee
    document.getElementById("rcptEmpName").textContent = asg.employee.name;
    document.getElementById("rcptEmpId").textContent = asg.employee.id;
    document.getElementById("rcptEmpPosition").textContent = asg.employee.position;
    document.getElementById("rcptEmpDept").textContent = asg.employee.department;
    document.getElementById("rcptEmpLocation").textContent = asg.employee.location;
    document.getElementById("rcptEmpEmail").textContent = asg.employee.email || "N/A";

    // Primary Device
    document.getElementById("rcptAssetTag").textContent = asg.device.assetTag || "N/A";
    document.getElementById("rcptDeviceName").textContent = asg.device.name;
    document.getElementById("rcptDeviceSpecs").textContent = asg.device.specs || asg.device.category;
    document.getElementById("rcptDeviceSN").textContent = asg.device.serialNumber;
    document.getElementById("rcptDeviceCondition").textContent = asg.device.condition || "Good";

    // Officer - exactly stamped on the receiving custody agreement
    const officerName = asg.officerFullName || asg.helpdeskOfficer || "Amr (IT Administrator)";
    document.getElementById("rcptOfficerName").textContent = officerName;
    document.getElementById("rcptOfficerSignature").textContent = `Authorized & Signed by ${officerName}`;
    document.getElementById("rcptOfficerDate").textContent = asg.dateAssigned;

    // Digital signature rendering for Handover Receipt
    const sigs = asg.signatures || {};
    const empSigImg = document.getElementById("rcptEmpSignatureImg");
    const empSigPlace = document.getElementById("rcptEmpSignaturePlaceholder");
    const empSignerName = document.getElementById("rcptEmpSignerName");
    const empSignDate = document.getElementById("rcptEmpSignDate");
    if (empSignerName) empSignerName.textContent = asg.employee.name;
    if (empSignDate) empSignDate.textContent = asg.dateAssigned;
    if (empSigImg) {
      if (sigs.employee) {
        empSigImg.src = sigs.employee;
        empSigImg.classList.remove("hidden");
        if (empSigPlace) empSigPlace.classList.add("hidden");
      } else {
        empSigImg.classList.add("hidden");
        if (empSigPlace) empSigPlace.classList.remove("hidden");
      }
    }

    const offSigImg = document.getElementById("rcptOfficerSignatureImg");
    const offSigText = document.getElementById("rcptOfficerSignatureText");
    if (offSigImg) {
      if (sigs.officer) {
        offSigImg.src = sigs.officer;
        offSigImg.classList.remove("hidden");
        if (offSigText) offSigText.classList.add("hidden");
      } else {
        offSigImg.classList.add("hidden");
        if (offSigText) offSigText.classList.remove("hidden");
      }
    }

    // Attached accessories table
    const accTableBody = document.getElementById("rcptAccessoriesBody");
    if (!asg.accessories || asg.accessories.length === 0) {
      accTableBody.innerHTML = `<tr><td colspan="4" class="py-2 px-3 text-center text-slate-400 italic">No additional accessories or cables issued with this asset.</td></tr>`;
    } else {
      accTableBody.innerHTML = asg.accessories.map(item => `
        <tr class="border-b border-slate-200">
          <td class="py-1.5 px-3 font-bold text-center">${item.quantity}</td>
          <td class="py-1.5 px-3 font-semibold text-slate-800">${item.name}</td>
          <td class="py-1.5 px-3 text-slate-600">${item.category || "Peripheral"}</td>
          <td class="py-1.5 px-3 text-slate-600 font-mono text-[11px]">${item.connectivity || item.model || "-"}</td>
        </tr>
      `).join("");
    }

    document.getElementById("receiptModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeReceiptModal() {
    document.getElementById("receiptModal").classList.add("hidden");
  },

  // -------------------------------------------------------------
  // STOCK ADJUSTMENT MODAL
  // -------------------------------------------------------------
  openStockAdjustModal(accId, defaultMode = 1) {
    const item = Store.getAccessoryById(accId);
    if (!item) return;

    this.adjustingItem = item;
    document.getElementById("adjustItemId").value = item.id;
    document.getElementById("adjustItemName").textContent = item.name;
    document.getElementById("adjustItemCurrentStock").textContent = item.stock;
    document.getElementById("adjustQty").value = 1;
    document.getElementById("adjustReason").value = defaultMode === 1 ? "Restock from shipment" : "Inventory adjustment";

    this.setAdjustMode(defaultMode);
    document.getElementById("stockAdjustModal").classList.remove("hidden");
  },

  setAdjustMode(mode) {
    this.adjustMode = mode;
    const btnAdd = document.getElementById("btnAdjustAdd");
    const btnSub = document.getElementById("btnAdjustSub");

    if (mode === 1) {
      btnAdd.className = "py-1.5 px-3 rounded-lg border text-xs font-bold border-emerald-500 bg-emerald-50 text-emerald-700";
      btnSub.className = "py-1.5 px-3 rounded-lg border text-xs font-bold border-slate-200 text-slate-600";
    } else {
      btnSub.className = "py-1.5 px-3 rounded-lg border text-xs font-bold border-rose-500 bg-rose-50 text-rose-700";
      btnAdd.className = "py-1.5 px-3 rounded-lg border text-xs font-bold border-slate-200 text-slate-600";
    }
  },

  closeStockAdjustModal() {
    document.getElementById("stockAdjustModal").classList.add("hidden");
    this.adjustingItem = null;
  },

  handleStockAdjustSubmit(event) {
    event.preventDefault();
    const id = document.getElementById("adjustItemId").value;
    const qty = parseInt(document.getElementById("adjustQty").value, 10);
    const reason = document.getElementById("adjustReason").value.trim();

    try {
      Store.adjustStock(id, qty * this.adjustMode, reason);
      this.closeStockAdjustModal();
      this.showToast("Stock updated successfully");
      this.renderAll();
    } catch (e) {
      alert("Adjustment failed: " + e.message);
    }
  },

  // -------------------------------------------------------------
  // ADD / EDIT DEVICE MODAL
  // -------------------------------------------------------------
  openAddDeviceModal() {
    document.getElementById("deviceForm").reset();
    document.getElementById("devEditId").value = "";
    document.getElementById("deviceModalTitle").innerHTML = `<i data-lucide="laptop" class="w-5 h-5 text-sky-400"></i> Add Hardware Device`;
    document.getElementById("devFormSN").disabled = false;
    if (document.getElementById("devFormCpu")) document.getElementById("devFormCpu").value = "";
    if (document.getElementById("devFormCores")) document.getElementById("devFormCores").value = "";
    if (document.getElementById("devFormRam")) document.getElementById("devFormRam").value = "";
    if (document.getElementById("devFormHardDisk")) document.getElementById("devFormHardDisk").value = "";
    document.getElementById("deviceModal").classList.remove("hidden");
    lucide.createIcons();
  },

  openEditDeviceModal(id) {
    const dev = Store.getDeviceById(id);
    if (!dev) return;

    document.getElementById("devEditId").value = dev.id;
    document.getElementById("devFormCategory").value = dev.category;
    document.getElementById("devFormAssetTag").value = dev.assetTag;
    document.getElementById("devFormBrand").value = dev.brand;
    document.getElementById("devFormModel").value = dev.model;
    document.getElementById("devFormSN").value = dev.serialNumber;
    document.getElementById("devFormStatus").value = dev.status;
    document.getElementById("devFormCondition").value = dev.condition;
    document.getElementById("devFormSpecs").value = dev.specs || "";
    if (document.getElementById("devFormCpu")) document.getElementById("devFormCpu").value = dev.processor || "";
    if (document.getElementById("devFormCores")) document.getElementById("devFormCores").value = dev.cores || "";
    if (document.getElementById("devFormRam")) document.getElementById("devFormRam").value = dev.ram || "";
    if (document.getElementById("devFormHardDisk")) document.getElementById("devFormHardDisk").value = dev.hardDisk || "";

    document.getElementById("deviceModalTitle").innerHTML = `<i data-lucide="edit-3" class="w-5 h-5 text-sky-400"></i> Edit Device: ${dev.name}`;
    document.getElementById("deviceModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeDeviceModal() {
    document.getElementById("deviceModal").classList.add("hidden");
  },

  saveDevice(event) {
    event.preventDefault();
    const editId = document.getElementById("devEditId").value;
    const category = document.getElementById("devFormCategory").value;
    const assetTag = document.getElementById("devFormAssetTag").value.trim();
    const brand = document.getElementById("devFormBrand").value.trim();
    const model = document.getElementById("devFormModel").value.trim();
    const sn = document.getElementById("devFormSN").value.trim();
    const status = document.getElementById("devFormStatus").value;
    const condition = document.getElementById("devFormCondition").value;
    const cpu = (document.getElementById("devFormCpu")?.value || "").trim();
    const cores = (document.getElementById("devFormCores")?.value || "").trim();
    const ram = (document.getElementById("devFormRam")?.value || "").trim();
    const hardDisk = (document.getElementById("devFormHardDisk")?.value || "").trim();
    const notesSpecs = document.getElementById("devFormSpecs").value.trim();

    // Auto-generate composed specs
    const specsParts = [];
    if (cpu) specsParts.push(cores ? `${cpu} (${cores})` : cpu);
    if (ram) specsParts.push(ram.toLowerCase().includes("ram") ? ram : `${ram} RAM`);
    if (hardDisk) specsParts.push(hardDisk);
    if (notesSpecs) specsParts.push(notesSpecs);
    const specs = specsParts.join(" • ") || notesSpecs || `${brand} ${model}`;

    try {
      if (editId) {
        Store.updateDevice(editId, {
          category, assetTag, brand, model, name: `${brand} ${model}`, serialNumber: sn,
          status, condition, specs, processor: cpu, cores, ram, hardDisk
        });
        this.showToast("Device updated successfully");
      } else {
        Store.addDevice({
          category, assetTag, brand, model, name: `${brand} ${model}`, serialNumber: sn,
          status, condition, specs, processor: cpu, cores, ram, hardDisk
        });
        this.showToast("New device added to inventory");
      }
      this.closeDeviceModal();
      this.renderAll();
    } catch (e) {
      alert("Error saving device: " + e.message);
    }
  },

  deleteDevice(id) {
    const dev = Store.getDeviceById(id);
    if (!dev) return;
    if (confirm(`Are you sure you want to delete ${dev.name} (S/N: ${dev.serialNumber})?`)) {
      try {
        Store.deleteDevice(id);
        this.showToast("Device deleted");
        this.renderAll();
      } catch (e) {
        alert("Delete failed: " + e.message);
      }
    }
  },

  // -------------------------------------------------------------
  // ADD ACCESSORY MODAL
  // -------------------------------------------------------------
  openAddAccessoryModal() {
    document.getElementById("accessoryForm").reset();
    document.getElementById("accessoryModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeAccessoryModal() {
    document.getElementById("accessoryModal").classList.add("hidden");
  },

  saveAccessory(event) {
    event.preventDefault();
    const category = document.getElementById("accFormCategory").value;
    const name = document.getElementById("accFormName").value.trim();
    const brand = document.getElementById("accFormBrand").value.trim();
    const conn = document.getElementById("accFormConn").value.trim();
    const stock = document.getElementById("accFormStock").value;
    const threshold = document.getElementById("accFormThreshold").value;

    try {
      Store.addAccessory({
        category, name, brand, connectivity: conn, stock, minThreshold: threshold
      });
      this.closeAccessoryModal();
      this.showToast("Accessory added to inventory");
      this.renderAll();
    } catch (e) {
      alert("Error adding item: " + e.message);
    }
  },

  // -------------------------------------------------------------
  // AUDIT LOG TAB
  // -------------------------------------------------------------
  renderAuditLog() {
    const logs = Store.getLogs();
    const tbody = document.getElementById("auditLogTableBody");
    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" class="py-6 text-center text-slate-400">No activity logs recorded.</td></tr>`;
      return;
    }

    tbody.innerHTML = logs.map(log => {
      const dateStr = new Date(log.timestamp).toLocaleString();
      let badge = "bg-slate-100 text-slate-700";
      if (log.type === "ASSIGNMENT_CREATED") badge = "bg-sky-100 text-sky-800";
      if (log.type === "ASSET_RETURNED") badge = "bg-amber-100 text-amber-800";
      if (log.type === "STOCK_ADJUSTMENT") badge = "bg-emerald-100 text-emerald-800";
      if (log.type === "DEVICE_DELETED") badge = "bg-rose-100 text-rose-800";

      return `
        <tr class="hover:bg-slate-50 border-b border-slate-100">
          <td class="py-2 px-3 text-slate-500 whitespace-nowrap text-xs">${dateStr}</td>
          <td class="py-2 px-2.5 whitespace-nowrap"><span class="px-2 py-0.5 rounded text-[11px] font-semibold ${badge}">${log.type}</span></td>
          <td class="py-2 px-3 text-slate-800 text-xs font-sans">${log.description}</td>
          <td class="py-2 px-3 text-slate-600 font-sans text-xs whitespace-nowrap">${log.user}</td>
        </tr>
      `;
    }).join("");
  },

  // -------------------------------------------------------------
  // BACKUP & EXPORTS
  // -------------------------------------------------------------
  exportDevicesCSV() {
    const csv = Store.exportDevicesCSV();
    this.downloadFile(csv, `Helpdesk_Devices_${new Date().toISOString().split("T")[0]}.csv`, "text/csv;charset=utf-8;");
    this.showToast("Devices report exported to CSV");
  },

  exportAssignmentsCSV() {
    const csv = Store.exportAssignmentsCSV();
    this.downloadFile(csv, `Helpdesk_Custody_Report_${new Date().toISOString().split("T")[0]}.csv`, "text/csv;charset=utf-8;");
    this.showToast("Custody report exported to CSV");
  },

  exportFullBackupJSON() {
    const json = Store.exportJSON();
    this.downloadFile(json, `Helpdesk_Inventory_Backup_${new Date().toISOString().split("T")[0]}.json`, "application/json");
    this.showToast("Full database backup downloaded");
  },

  handleImportJSON(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        Store.importJSON(e.target.result);
        this.renderAll();
        this.showToast("Database restored successfully from JSON backup!");
      } catch (err) {
        alert("Failed to restore backup: " + err.message);
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  },

  resetToDemoData() {
    if (confirm("Reset all hardware inventory, accessories, and custody logs to factory sample data? This will overwrite recent modifications.")) {
      Store.resetToDefaults();
      this.renderAll();
      this.showToast("System database reset to sample demo data.");
    }
  },

  downloadFile(content, fileName, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  // -------------------------------------------------------------
  // USERS & PRIVILEGES MANAGEMENT (ADMIN ONLY)
  // -------------------------------------------------------------
  renderUsers() {
    const users = Store.getUsers();
    const currentUser = Store.getCurrentUser();
    const tbody = document.getElementById("usersTableBody");
    if (!tbody) return;

    if (users.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-6 text-center text-slate-400">No users found.</td></tr>`;
      return;
    }

    tbody.innerHTML = users.map(u => {
      const isAmr = u.username.toLowerCase() === "amr";
      const isMe = currentUser && currentUser.id === u.id;
      const initial = (u.fullName || u.username).charAt(0).toUpperCase();

      let roleBadge = "bg-slate-100 text-slate-700";
      if (u.role === "Admin") roleBadge = "bg-amber-100 text-amber-800 border border-amber-300";
      if (u.role === "Technician") roleBadge = "bg-sky-100 text-sky-800 border border-sky-300";
      if (u.role === "Viewer") roleBadge = "bg-purple-100 text-purple-800 border border-purple-300";

      // Render privilege tags
      const p = u.privileges || {};
      const privPills = [];
      if (p.canAssign) privPills.push(`<span class="inline-block text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">Assign Assets</span>`);
      if (p.canReturn) privPills.push(`<span class="inline-block text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded border border-emerald-200">Returns</span>`);
      if (p.canManageDevices) privPills.push(`<span class="inline-block text-[10px] bg-blue-50 text-blue-700 px-1.5 py-0.5 rounded border border-blue-200">Hardware CRUD</span>`);
      if (p.canManageAccessories) privPills.push(`<span class="inline-block text-[10px] bg-sky-50 text-sky-700 px-1.5 py-0.5 rounded border border-sky-200">Accessories</span>`);
      if (p.canManageUsers) privPills.push(`<span class="inline-block text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded border border-amber-200 font-bold">Manage Users</span>`);
      if (p.canExportData) privPills.push(`<span class="inline-block text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200">Export Reports</span>`);

      return `
        <tr class="hover:bg-slate-50 transition border-b border-slate-100">
          <td class="py-2 px-3">
            <div class="flex items-center gap-2">
              <div class="w-7 h-7 rounded-full bg-gradient-to-tr from-sky-500 to-indigo-600 text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0">
                ${initial}
              </div>
              <div class="min-w-0">
                <div class="font-bold text-slate-800 font-mono text-xs flex items-center gap-1">
                  ${u.username}
                  ${isMe ? `<span class="text-[9px] bg-sky-100 text-sky-800 px-1 py-0.2 rounded font-sans font-semibold">You</span>` : ""}
                </div>
                <div class="text-[10px] text-slate-400 truncate max-w-[120px]">${u.email || "No email"}</div>
              </div>
            </div>
          </td>
          <td class="py-2 px-3">
            <div class="font-bold text-slate-900 text-xs sm:text-sm">${u.fullName}</div>
            <div class="text-[11px] text-slate-500">${u.title || "IT Helpdesk Specialist"}</div>
          </td>
          <td class="py-2 px-2.5">
            <span class="px-2 py-0.5 rounded text-[11px] font-bold ${roleBadge} whitespace-nowrap">
              ${u.role}
            </span>
          </td>
          <td class="py-2 px-2.5 max-w-xs">
            <div class="flex flex-wrap gap-1">
              ${privPills.join("")}
            </div>
          </td>
          <td class="py-2 px-2.5 text-xs text-slate-500 font-mono whitespace-nowrap">${u.createdAt || "-"}</td>
          <td class="py-2 px-3 text-right whitespace-nowrap space-x-1">
            <button onclick="App.openEditUserModal('${u.id}')" title="Edit User & Privileges" class="p-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium inline-flex items-center gap-1">
              <i data-lucide="edit-3" class="w-3.5 h-3.5"></i>
              <span>Edit</span>
            </button>
            ${(!isAmr && !isMe) ? `
              <button onclick="App.deleteUser('${u.id}')" title="Delete User" class="p-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium inline-flex items-center gap-1">
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                <span>Delete</span>
              </button>
            ` : ""}
          </td>
        </tr>
      `;
    }).join("");

    lucide.createIcons();
  },

  openCreateUserModal() {
    const currentUser = Store.getCurrentUser();
    if (!currentUser || currentUser.role !== "Admin") {
      alert("Access Denied: Only Administrator accounts can create new users.");
      return;
    }

    document.getElementById("userForm").reset();
    document.getElementById("userEditId").value = "";
    document.getElementById("userModalTitle").innerHTML = `<i data-lucide="user-plus" class="w-5 h-5 text-amber-400"></i> Create New User`;
    document.getElementById("userFormUsername").disabled = false;
    document.getElementById("userFormRole").value = "Technician";
    this.handleUserRolePresetChange();
    document.getElementById("userModal").classList.remove("hidden");
    lucide.createIcons();
  },

  openEditUserModal(userId) {
    const currentUser = Store.getCurrentUser();
    if (!currentUser || currentUser.role !== "Admin") {
      alert("Access Denied: Only Administrator accounts can edit users or assign privileges.");
      return;
    }

    const user = Store.getUserById(userId);
    if (!user) return;

    document.getElementById("userEditId").value = user.id;
    document.getElementById("userFormUsername").value = user.username;
    document.getElementById("userFormUsername").disabled = user.username.toLowerCase() === "amr";
    document.getElementById("userFormPassword").value = user.password;
    document.getElementById("userFormFullName").value = user.fullName;
    document.getElementById("userFormTitle").value = user.title || "";
    document.getElementById("userFormEmail").value = user.email || "";
    document.getElementById("userFormRole").value = user.role;

    // Load custom privileges
    const p = user.privileges || {};
    document.getElementById("privCanAssign").checked = !!p.canAssign;
    document.getElementById("privCanReturn").checked = !!p.canReturn;
    document.getElementById("privCanManageDevices").checked = !!p.canManageDevices;
    document.getElementById("privCanManageAccessories").checked = !!p.canManageAccessories;
    document.getElementById("privCanManageUsers").checked = !!p.canManageUsers;
    document.getElementById("privCanExportData").checked = !!p.canExportData;

    this.handleUserRolePresetChange();

    document.getElementById("userModalTitle").innerHTML = `<i data-lucide="shield" class="w-5 h-5 text-amber-400"></i> Edit User: ${user.fullName}`;
    document.getElementById("userModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeUserModal() {
    document.getElementById("userModal").classList.add("hidden");
  },

  handleUserRolePresetChange() {
    const role = document.getElementById("userFormRole").value;
    const canAssign = document.getElementById("privCanAssign");
    const canReturn = document.getElementById("privCanReturn");
    const canDevices = document.getElementById("privCanManageDevices");
    const canAcc = document.getElementById("privCanManageAccessories");
    const canUsers = document.getElementById("privCanManageUsers");
    const canExport = document.getElementById("privCanExportData");

    if (role === "Admin") {
      canAssign.checked = true;
      canReturn.checked = true;
      canDevices.checked = true;
      canAcc.checked = true;
      canUsers.checked = true;
      canUsers.disabled = false;
      canExport.checked = true;
    } else if (role === "Technician") {
      canAssign.checked = true;
      canReturn.checked = true;
      canDevices.checked = true;
      canAcc.checked = true;
      canUsers.checked = false;
      canUsers.disabled = true; // Only Admin can have user management privileges
      canExport.checked = true;
    } else { // Viewer
      canAssign.checked = false;
      canReturn.checked = false;
      canDevices.checked = false;
      canAcc.checked = false;
      canUsers.checked = false;
      canUsers.disabled = true; // Only Admin can have user management privileges
      canExport.checked = true;
    }
  },

  handleUserSubmit(event) {
    event.preventDefault();
    const currentUser = Store.getCurrentUser();
    if (!currentUser || currentUser.role !== "Admin") {
      alert("Access Denied: Only Administrator accounts can create users or modify privileges.");
      return;
    }

    const editId = document.getElementById("userEditId").value;
    const username = document.getElementById("userFormUsername").value.trim().toLowerCase();
    const password = document.getElementById("userFormPassword").value;
    const fullName = document.getElementById("userFormFullName").value.trim();
    const title = document.getElementById("userFormTitle").value.trim();
    const email = document.getElementById("userFormEmail").value.trim();
    const role = document.getElementById("userFormRole").value;

    const privileges = {
      canAssign: document.getElementById("privCanAssign").checked,
      canReturn: document.getElementById("privCanReturn").checked,
      canManageDevices: document.getElementById("privCanManageDevices").checked,
      canManageAccessories: document.getElementById("privCanManageAccessories").checked,
      canManageUsers: role === "Admin", // Strictly Admin only
      canExportData: document.getElementById("privCanExportData").checked,
      canResetData: role === "Admin"
    };

    try {
      if (editId) {
        Store.updateUser(editId, {
          username, password, fullName, title, email, role, privileges
        });
        this.showToast(`User '${fullName}' updated successfully`);
      } else {
        Store.createUser({
          username, password, fullName, title, email, role, privileges
        });
        this.showToast(`User '${fullName}' created successfully`);
      }

      this.closeUserModal();
      this.renderAll();
    } catch (err) {
      alert("Error saving user: " + err.message);
    }
  },

  deleteUser(userId) {
    const currentUser = Store.getCurrentUser();
    if (!currentUser || currentUser.role !== "Admin") {
      alert("Access Denied: Only Administrator accounts can delete users.");
      return;
    }

    const user = Store.getUserById(userId);
    if (!user) return;
    if (confirm(`Are you sure you want to delete user account '${user.username}' (${user.fullName})?`)) {
      try {
        Store.deleteUser(userId);
        this.showToast(`User '${user.username}' deleted`);
        this.renderAll();
      } catch (err) {
        alert("Delete failed: " + err.message);
      }
    }
  },

  // -------------------------------------------------------------
  // AUTHENTICATION & LOGIN SCREEN
  // -------------------------------------------------------------
  openLoginModal() {
    const modal = document.getElementById("loginModal");
    if (modal) {
      modal.classList.remove("hidden");
      modal.classList.add("flex");
    }
    const form = document.getElementById("loginForm");
    if (form) form.reset();
    const err = document.getElementById("loginErrorMsg");
    if (err) {
      err.classList.add("hidden");
      err.textContent = "";
    }
    const usernameInput = document.getElementById("loginUsername");
    if (usernameInput) setTimeout(() => usernameInput.focus(), 150);
    lucide.createIcons();
  },

  closeLoginModal() {
    const user = Store.getCurrentUser();
    if (!user) {
      this.showToast("Authentication required to access Helpdesk Inventory.");
      return;
    }
    const modal = document.getElementById("loginModal");
    if (modal) {
      modal.classList.add("hidden");
      modal.classList.remove("flex");
    }
  },

  fillCredentials(username, password) {
    const uInput = document.getElementById("loginUsername");
    const pInput = document.getElementById("loginPassword");
    if (uInput) uInput.value = username;
    if (pInput) pInput.value = password;
    const err = document.getElementById("loginErrorMsg");
    if (err) err.classList.add("hidden");
    if (pInput) pInput.focus();
  },

  togglePasswordVisibility() {
    const pInput = document.getElementById("loginPassword");
    const icon = document.getElementById("togglePasswordIcon");
    if (!pInput) return;
    if (pInput.type === "password") {
      pInput.type = "text";
      if (icon) icon.setAttribute("data-lucide", "eye-off");
    } else {
      pInput.type = "password";
      if (icon) icon.setAttribute("data-lucide", "eye");
    }
    lucide.createIcons();
  },

  async handleLoginSubmit(event) {
    event.preventDefault();
    const u = document.getElementById("loginUsername").value;
    const p = document.getElementById("loginPassword").value;
    const err = document.getElementById("loginErrorMsg");

    try {
      const user = await Store.login(u, p);
      const modal = document.getElementById("loginModal");
      if (modal) {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
      }
      this.updateAuthUI();
      this.renderAll();
      this.setupDefaults();
      this.initSignatures();
      this.populateWebhookSettings();
      lucide.createIcons();
      this.showToast(`Welcome back, ${user.fullName}!`);
    } catch (error) {
      if (err) {
        err.innerHTML = `<i data-lucide="alert-circle" class="w-4 h-4 shrink-0"></i><span>${error.message}</span>`;
        err.classList.remove("hidden");
        lucide.createIcons();
      } else {
        alert(error.message);
      }
    }
  },

  handleLogout() {
    Store.logout();
    this.openLoginModal();
    this.showToast("Signed out successfully. Please log in to continue.");
  },

  // -------------------------------------------------------------
  // DEVICE LIFE CYCLE & CUSTODY JOURNEY TRACKER
  // -------------------------------------------------------------
  openLifecycleModal(deviceId) {
    const dev = Store.getDeviceById(deviceId);
    if (!dev) return;

    const timeline = Store.getDeviceLifecycle(deviceId);

    // Meta Header
    document.getElementById("lifecycleModalDeviceName").textContent = dev.name;
    document.getElementById("lifecycleModalDeviceMeta").textContent = `Asset Tag: ${dev.assetTag} • S/N: ${dev.serialNumber} • ${dev.category}`;
    
    // Status Badge
    const badge = document.getElementById("lifecycleModalStatusBadge");
    if (badge) {
      badge.textContent = dev.status;
      badge.className = `text-[10px] px-2.5 py-0.5 rounded-full font-bold ${
        dev.status === "Available" ? "bg-emerald-100 text-emerald-800 border border-emerald-200" :
        dev.status === "Assigned" ? "bg-indigo-100 text-indigo-800 border border-indigo-200" :
        dev.status === "In Maintenance" ? "bg-amber-100 text-amber-800 border border-amber-200" : "bg-slate-100 text-slate-800 border border-slate-200"
      }`;
    }

    // Top Overview Card
    document.getElementById("lcCardStatus").textContent = dev.status;
    document.getElementById("lcCardCondition").textContent = dev.condition || "Good";
    document.getElementById("lcCardCustodian").textContent = (dev.status === "Assigned" && dev.assignedTo)
      ? `${dev.assignedTo.name} (${dev.assignedTo.department})`
      : `In IT Storage (${dev.location || "HQ"})`;
    document.getElementById("lcCardTotalTransfers").textContent = timeline.length;

    // Render Chronological Timeline
    const container = document.getElementById("lifecycleTimelineContainer");
    if (!container) return;

    if (timeline.length === 0) {
      container.innerHTML = `<p class="text-xs text-slate-400">No lifecycle events recorded for this device yet.</p>`;
    } else {
      container.innerHTML = timeline.map((evt, idx) => {
        let dotColor = "bg-sky-500 ring-sky-100";
        let iconName = "arrow-right";
        let badgeClass = "bg-sky-50 text-sky-700 border-sky-200";

        if (evt.type === "COMMISSIONED") {
          dotColor = "bg-emerald-500 ring-emerald-100";
          iconName = "package";
          badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
        } else if (evt.type === "DELIVERED") {
          dotColor = "bg-sky-500 ring-sky-100";
          iconName = "user-check";
          badgeClass = "bg-sky-50 text-sky-700 border-sky-200";
        } else if (evt.type === "RETURNED") {
          dotColor = "bg-indigo-500 ring-indigo-100";
          iconName = "rotate-ccw";
          badgeClass = "bg-indigo-50 text-indigo-700 border-indigo-200";
        } else if (evt.type === "REDELIVERED") {
          dotColor = "bg-purple-500 ring-purple-100";
          iconName = "refresh-cw";
          badgeClass = "bg-purple-50 text-purple-700 border-purple-200";
        } else if (evt.type === "MAINTENANCE") {
          dotColor = "bg-amber-500 ring-amber-100";
          iconName = "wrench";
          badgeClass = "bg-amber-50 text-amber-700 border-amber-200";
        }

        return `
          <div class="relative pl-6 group">
            <!-- Timeline Pin / Dot -->
            <div class="absolute -left-[1.375rem] top-1.5 w-6 h-6 rounded-full ${dotColor} ring-4 flex items-center justify-center text-white shadow-xs">
              <i data-lucide="${iconName}" class="w-3 h-3"></i>
            </div>

            <!-- Event Card -->
            <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-xs hover:border-slate-300 transition">
              <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-slate-800">${evt.title}</span>
                  <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${badgeClass}">
                    ${evt.type}
                  </span>
                </div>
                <span class="text-xs font-mono font-medium text-slate-400">${evt.date}</span>
              </div>

              <p class="text-xs text-slate-600 mb-2 leading-relaxed">${evt.details}</p>

              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                <div>
                  ${evt.voucherNumber ? `<span class="font-mono font-bold text-slate-700">Ref: ${evt.voucherNumber}</span>` : ""}
                  ${evt.condition ? ` &bull; Condition: <strong class="text-slate-700">${evt.condition}</strong>` : ""}
                </div>
                <div>
                  IT Officer: <strong class="text-slate-700">${evt.officer || "IT Support"}</strong>
                </div>
              </div>
            </div>
          </div>
        `;
      }).join("");
    }

    document.getElementById("deviceLifecycleModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeLifecycleModal() {
    document.getElementById("deviceLifecycleModal").classList.add("hidden");
  },

  printLifecycleReport() {
    window.print();
  },

  // -------------------------------------------------------------
  // QR CODE ASSET STICKER LABEL GENERATOR
  // -------------------------------------------------------------
  openQrLabelModal(deviceId) {
    const dev = Store.getDeviceById(deviceId);
    if (!dev) return;

    document.getElementById("qrLabelAssetTag").textContent = dev.assetTag;
    document.getElementById("qrLabelDeviceName").textContent = dev.name;
    document.getElementById("qrLabelSerial").textContent = `S/N: ${dev.serialNumber}`;

    const qrContainer = document.getElementById("qrCodeContainer");
    qrContainer.innerHTML = "";

    // Generate high contrast QR Code
    if (typeof QRCode !== "undefined") {
      new QRCode(qrContainer, {
        text: dev.assetTag,
        width: 128,
        height: 128,
        colorDark: "#000000",
        colorLight: "#ffffff",
        correctLevel: QRCode.CorrectLevel.H
      });
    } else {
      // Offline fallback high-contrast SVG
      qrContainer.innerHTML = `
        <svg viewBox="0 0 100 100" class="w-32 h-32">
          <rect width="100" height="100" fill="#ffffff" />
          <path d="M10 10h24v24h-24zM66 10h24v24h-24zM10 66h24v24h-24zM16 16h12v12h-12zM72 16h12v12h-12zM16 72h12v12h-12zM42 10h16v16h-16zM10 42h16v16h-16zM42 42h16v16h-16zM68 42h22v10h-22zM42 68h16v22h-16zM68 68h22v22h-22z" fill="#000000" />
        </svg>
      `;
    }

    document.getElementById("qrLabelModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeQrLabelModal() {
    document.getElementById("qrLabelModal").classList.add("hidden");
  },

  printQrLabel() {
    window.print();
  },

  // -------------------------------------------------------------
  // CAMERA BARCODE & QR SCANNER
  // -------------------------------------------------------------
  html5QrScanner: null,
  activeScannedDevice: null,

  openScannerModal() {
    this.activeScannedDevice = null;
    const resultCard = document.getElementById("scannerResultCard");
    if (resultCard) resultCard.classList.add("hidden");
    const manualInput = document.getElementById("manualScannerInput");
    if (manualInput) {
      manualInput.value = "";
      setTimeout(() => manualInput.focus(), 200);
    }
    document.getElementById("scannerModal").classList.remove("hidden");
    lucide.createIcons();
  },

  closeScannerModal() {
    this.stopCameraScanning();
    document.getElementById("scannerModal").classList.add("hidden");
  },

  async startCameraScanning() {
    const video = document.getElementById("scannerVideo");
    const placeholder = document.getElementById("scannerPlaceholder");
    const overlay = document.getElementById("scannerAimOverlay");

    try {
      if (typeof Html5Qrcode !== "undefined") {
        if (!this.html5QrScanner) {
          this.html5QrScanner = new Html5Qrcode("scannerReader");
        }
        if (placeholder) placeholder.classList.add("hidden");
        if (overlay) overlay.classList.remove("hidden");
        await this.html5QrScanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => {
            this.handleScanResult(decodedText);
          },
          () => {}
        );
      } else if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (video) {
          video.srcObject = stream;
          video.classList.remove("hidden");
          video.play();
        }
        if (placeholder) placeholder.classList.add("hidden");
        if (overlay) overlay.classList.remove("hidden");
      }
    } catch (e) {
      this.showToast("Camera access unavailable. You can enter or scan with a USB barcode reader.");
    }
  },

  stopCameraScanning() {
    if (this.html5QrScanner) {
      this.html5QrScanner.stop().catch(() => {});
      this.html5QrScanner = null;
    }
    const video = document.getElementById("scannerVideo");
    if (video && video.srcObject) {
      video.srcObject.getTracks().forEach(t => t.stop());
      video.srcObject = null;
      video.classList.add("hidden");
    }
    const placeholder = document.getElementById("scannerPlaceholder");
    if (placeholder) placeholder.classList.remove("hidden");
    const overlay = document.getElementById("scannerAimOverlay");
    if (overlay) overlay.classList.add("hidden");
  },

  handleScanResult(scannedCode) {
    if (!scannedCode) return;
    const code = scannedCode.trim().toUpperCase();
    const devices = Store.getDevices();
    const match = devices.find(d => 
      (d.assetTag && d.assetTag.toUpperCase() === code) ||
      (d.serialNumber && d.serialNumber.toUpperCase() === code) ||
      (d.id && d.id.toUpperCase() === code)
    );

    if (match) {
      this.activeScannedDevice = match;
      this.showScannedDeviceMatch(match);
      this.stopCameraScanning();
    } else {
      this.showToast(`No hardware asset found matching code: ${code}`);
    }
  },

  handleManualScanSubmit() {
    const input = document.getElementById("manualScannerInput");
    if (!input || !input.value.trim()) return;
    this.handleScanResult(input.value);
  },

  showScannedDeviceMatch(device) {
    const card = document.getElementById("scannerResultCard");
    if (!card) return;

    document.getElementById("scannedDeviceName").textContent = device.name;
    document.getElementById("scannedDeviceMeta").textContent = `Tag: ${device.assetTag} • S/N: ${device.serialNumber} • ${device.category}`;
    
    const badge = document.getElementById("scannedDeviceStatusBadge");
    badge.textContent = device.status;
    badge.className = `px-2 py-0.5 rounded-full text-xs font-bold ${
      device.status === "Available" ? "bg-emerald-100 text-emerald-800" :
      device.status === "Assigned" ? "bg-indigo-100 text-indigo-800" : "bg-slate-100 text-slate-800"
    }`;

    const assignBtn = document.getElementById("btnScanActionAssign");
    if (assignBtn) {
      assignBtn.style.display = device.status === "Available" ? "inline-block" : "none";
    }

    card.classList.remove("hidden");
    lucide.createIcons();
  },

  handleScanAction(action) {
    if (!this.activeScannedDevice) return;
    const devId = this.activeScannedDevice.id;
    this.closeScannerModal();

    if (action === "assign") {
      this.openAssignTab(devId);
    } else if (action === "lifecycle") {
      this.openLifecycleModal(devId);
    } else if (action === "qr") {
      this.openQrLabelModal(devId);
    }
  },

  // -------------------------------------------------------------
  // NOTIFICATIONS & WEBHOOKS CONTROLLER
  // -------------------------------------------------------------
  populateWebhookSettings() {
    const settings = Store.getNotificationSettings();
    const urlInput = document.getElementById("webhookUrlInput");
    const daysSelect = document.getElementById("webhookWarrantyDays");
    const chkLowStock = document.getElementById("webhookNotifyLowStock");
    const chkWarranty = document.getElementById("webhookNotifyWarranty");
    const chkAssign = document.getElementById("webhookNotifyAssignment");

    if (urlInput) urlInput.value = settings.webhookUrl || "";
    if (daysSelect) daysSelect.value = String(settings.warrantyThresholdDays || 60);
    if (chkLowStock) chkLowStock.checked = !!settings.notifyLowStock;
    if (chkWarranty) chkWarranty.checked = !!settings.notifyWarranty;
    if (chkAssign) chkAssign.checked = !!settings.notifyAssignment;
  },

  saveWebhookSettings() {
    const urlInput = document.getElementById("webhookUrlInput");
    const daysSelect = document.getElementById("webhookWarrantyDays");
    const chkLowStock = document.getElementById("webhookNotifyLowStock");
    const chkWarranty = document.getElementById("webhookNotifyWarranty");
    const chkAssign = document.getElementById("webhookNotifyAssignment");

    const settings = {
      webhookUrl: urlInput ? urlInput.value.trim() : "",
      warrantyThresholdDays: daysSelect ? parseInt(daysSelect.value, 10) : 60,
      notifyLowStock: chkLowStock ? chkLowStock.checked : true,
      notifyWarranty: chkWarranty ? chkWarranty.checked : true,
      notifyAssignment: chkAssign ? chkAssign.checked : true
    };

    Store.saveNotificationSettings(settings);
    this.showToast("Notification and Webhook preferences saved successfully!");
  },

  async testWebhookAlert() {
    const urlInput = document.getElementById("webhookUrlInput");
    const url = urlInput ? urlInput.value.trim() : "";
    if (!url) {
      alert("Please enter a valid Webhook URL before testing.");
      return;
    }
    this.saveWebhookSettings();
    this.showToast("Dispatching test alert to Webhook...");
    const success = await Store.triggerWebhookAlert(
      "IT Helpdesk Alert",
      "Webhook alert test connection verified from IT Helpdesk Inventory System."
    );
    if (success) {
      this.showToast("Webhook test successful! Check your Teams/Slack channel.");
    } else {
      this.showToast("Webhook test sent (verify target channel).");
    }
  },

  checkWarrantyAudit() {
    const daysSelect = document.getElementById("webhookWarrantyDays");
    const days = daysSelect ? parseInt(daysSelect.value, 10) : 60;
    const upcoming = Store.checkExpiringWarranties(days);
    if (upcoming.length === 0) {
      alert(`All clear: No hardware assets have manufacturer warranties expiring within the next ${days} days.`);
      return;
    }
    const list = upcoming.map(u => `• ${u.device.name} [S/N: ${u.device.serialNumber}] - Expires on ${u.warrantyUntil} (${u.daysLeft} days left)`).join("\n");
    alert(`Hardware Warranty Audit Alert (${upcoming.length} device(s) expiring within ${days} days):\n\n${list}`);
  },

  // -------------------------------------------------------------
  // TOAST NOTIFICATIONS
  // -------------------------------------------------------------
  showToast(message) {
    const toast = document.getElementById("toastNotification");
    const msg = document.getElementById("toastMessage");
    if (!toast || !msg) return;

    msg.textContent = message;
    toast.classList.remove("translate-y-20", "opacity-0");
    toast.classList.add("translate-y-0", "opacity-100");

    setTimeout(() => {
      toast.classList.add("translate-y-20", "opacity-0");
      toast.classList.remove("translate-y-0", "opacity-100");
    }, 3500);
  }
};

// Start application when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  App.init();
});
