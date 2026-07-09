// ============================================================================
// MERCADINHO ADMIN & PDV - STATE & DB CONTROLLER
// ============================================================================

// Database Structure Initialization
const DEFAULT_PRODUCTS = [
  { id: 1, name: "Azeite de Oliva Gallo 500ml", sku: "DES-001", category: "Despensa", price: 34.90, stock: 15, maxStock: 50, image: "azeite.jpg" },
  { id: 2, name: "Café Torrado e Moído Vácuo 500g", sku: "BEB-002", category: "Bebidas", price: 18.50, stock: 4, maxStock: 30, image: "café.jpg" },
  { id: 3, name: "Refrigerante Coca-Cola Pet 2L", sku: "BEB-003", category: "Bebidas", price: 8.90, stock: 45, maxStock: 100, image: "coca-cola.jpg" },
  { id: 4, name: "Leite Integral UHT Caixa 1L", sku: "LAT-004", category: "Laticínios", price: 5.20, stock: 22, maxStock: 60, image: "leite.jpg" },
  { id: 5, name: "Maçã Gala Selecionada (kg)", sku: "HOR-005", category: "Hortifrúti", price: 9.80, stock: 12, maxStock: 40, image: "maçã.jpg" },
  { id: 6, name: "Ovos Brancos Mantiqueira 12un", sku: "LAT-006", category: "Laticínios", price: 15.90, stock: 8, maxStock: 25, image: "ovos.jpg" },
  { id: 7, name: "Pão de Forma Tradicional 500g", sku: "PAD-007", category: "Padaria", price: 6.50, stock: 30, maxStock: 40, image: "pão.jpg" },
  { id: 8, name: "Queijo Prato Fatiado Forma 200g", sku: "LAT-008", category: "Laticínios", price: 42.00, stock: 3, maxStock: 15, image: "queijo.jpg" }
];

const DEFAULT_TRANSACTIONS = [
  { id: 1001, client: "Maria Silva", time: "Hoje, 14:10", value: 48.70, status: "Pago", type: "PIX" },
  { id: 1002, client: "João de Souza", time: "Hoje, 11:22", value: 112.50, status: "Pago", type: "Crédito" },
  { id: 1003, client: "Consumidor Geral", time: "Hoje, 09:45", value: 15.40, status: "Pago", type: "Dinheiro" },
  { id: 1004, client: "Ana Santos", time: "Ontem, 18:30", value: 89.90, status: "Pago", type: "Débito" },
  { id: 1005, client: "Carlos Oliveira", time: "Ontem, 16:15", value: 34.00, status: "Pendente", type: "Dinheiro" }
];

const DEFAULT_INVENTORY_LOGS = [
  { id: 1, sku: "DES-001", name: "Azeite de Oliva Gallo 500ml", qty: 20, type: "Entrada", date: "09/07/2026 08:30", reason: "Compra de fornecedor", operator: "Admin" },
  { id: 2, sku: "BEB-002", name: "Café Torrado e Moído Vácuo 500g", qty: -2, type: "Saída", date: "09/07/2026 10:12", reason: "Ajuste de validade expirada", operator: "Admin" },
  { id: 3, sku: "BEB-003", name: "Refrigerante Coca-Cola Pet 2L", qty: 50, type: "Entrada", date: "08/07/2026 14:45", reason: "Reposição de estoque", operator: "Admin" },
  { id: 4, sku: "LAT-008", name: "Queijo Prato Fatiado Forma 200g", qty: -1, type: "Saída", date: "08/07/2026 17:02", reason: "Avaria (embalagem danificada)", operator: "Admin" }
];

const DEFAULT_SETTINGS = {
  storeName: "Mercadinho do Bairro Ltda",
  cnpj: "12.345.678/0001-99",
  currency: "brl",
  icmsRate: 8,
  terminalName: "Terminal PDV Principal #01",
  phone: "(11) 98765-4321",
  address: "Av. Principal, 1000 - Centro"
};

// Main Database Engine
class MercadinhoDB {
  static get data() {
    if (this._cache) {
      return this._cache;
    }

    const raw = localStorage.getItem("mercadinho_db");
    if (!raw) {
      this._cache = {
        products: DEFAULT_PRODUCTS,
        transactions: DEFAULT_TRANSACTIONS,
        inventory_logs: DEFAULT_INVENTORY_LOGS,
        settings: DEFAULT_SETTINGS
      };
      localStorage.setItem("mercadinho_db", JSON.stringify(this._cache));
      return this._cache;
    }

    try {
      this._cache = JSON.parse(raw);
    } catch (error) {
      this._cache = {
        products: DEFAULT_PRODUCTS,
        transactions: DEFAULT_TRANSACTIONS,
        inventory_logs: DEFAULT_INVENTORY_LOGS,
        settings: DEFAULT_SETTINGS
      };
      localStorage.setItem("mercadinho_db", JSON.stringify(this._cache));
    }

    return this._cache;
  }

  static save(data) {
    this._cache = data;
    localStorage.setItem("mercadinho_db", JSON.stringify(data));
  }

  static reset() {
    this._cache = null;
    localStorage.removeItem("mercadinho_db");
  }
}

function formatCurrency(value) {
  const amount = Number(value || 0);
  return `R$ ${amount.toFixed(2).replace(".", ",")}`;
}

function getElement(id) {
  return document.getElementById(id);
}

function debounce(fn, delay = 150) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function calculateFinanceSummary(db) {
  const totalSalesVal = db.transactions.filter(t => t.status === "Pago").reduce((acc, t) => acc + t.value, 0);
  const productPriceMap = new Map(db.products.map(item => [item.sku, item.price]));
  let customPurchaseCostVal = 0;

  db.inventory_logs.forEach(log => {
    if (log.type === "Entrada" && !log.reason.includes("Ajuste")) {
      const price = productPriceMap.get(log.sku) || 10;
      customPurchaseCostVal += log.qty * price * 0.60;
    }
  });

  const goodsCostVal = totalSalesVal * 0.60;
  const totalExpenseVal = goodsCostVal + (customPurchaseCostVal * 0.1);
  const netBalanceVal = totalSalesVal - totalExpenseVal;
  return { totalSalesVal, totalExpenseVal, netBalanceVal };
}

// ============================================================================
// GLOBAL ROUTINES (ON LOAD FOR ALL PAGES)
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  checkAuth();
  initSharedUI();

  // Route-Specific execution based on active page body/id
  const path = window.location.pathname;
  const page = path.substring(path.lastIndexOf("/") + 1);

  if (page === "login.html") {
    initLoginPage();
  } else if (page === "dashboard.html") {
    initDashboardPage();
  } else if (page === "inventory.html") {
    initInventoryPage();
  } else if (page === "finance.html") {
    initFinancePage();
  } else if (page === "reports.html") {
    initReportsPage();
  } else if (page === "settings.html") {
    initSettingsPage();
  }
});

// ============================================================================
// STATE ENGINE: AUTHENTICATION GATE
// ============================================================================
function checkAuth() {
  const isLoggedIn = localStorage.getItem("mercadinho_isLoggedIn") === "true";
  const path = window.location.pathname;
  const page = path.substring(path.lastIndexOf("/") + 1);

  // If on index, redirect to login or dashboard
  if (page === "" || page === "index.html") {
    if (isLoggedIn) {
      window.location.href = "dashboard.html";
    } else {
      window.location.href = "login.html";
    }
    return;
  }

  // Auth Protection rules
  if (!isLoggedIn && page !== "login.html") {
    window.location.href = "login.html";
  } else if (isLoggedIn && page === "login.html") {
    window.location.href = "dashboard.html";
  }
}

// ============================================================================
// STATE ENGINE: THEME CONTROLLER
// ============================================================================
function initTheme() {
  const currentTheme = localStorage.getItem("mercadinho_theme") || "light";
  document.body.classList.add("no-theme-transition");
  applyTheme(currentTheme);
  requestAnimationFrame(() => {
    document.body.classList.remove("no-theme-transition");
  });

  // Bind any theme switches (independent or on pages)
  const togglers = ["btn-theme-toggle", "btn-login-theme-toggle"];
  togglers.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("click", () => {
        const activeTheme = document.body.classList.contains("dark") ? "light" : "dark";
        applyTheme(activeTheme);
      });
    }
  });
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.classList.toggle("dark", isDark);
  document.body.classList.toggle("dark", isDark);
  localStorage.setItem("mercadinho_theme", isDark ? "dark" : "light");

  document.querySelectorAll(".icon-sun").forEach(el => el.style.display = isDark ? "block" : "none");
  document.querySelectorAll(".icon-moon").forEach(el => el.style.display = isDark ? "none" : "block");
}

// ============================================================================
// UI ENGINE: SHARED INTERFACE LOGIC (SIDEBAR / TOPBAR / TOASTS)
// ============================================================================
function initSharedUI() {
  const path = window.location.pathname;
  const page = path.substring(path.lastIndexOf("/") + 1);
  if (page === "login.html" || page === "index.html" || page === "") return;

  // Render Display User Name
  const userEl = document.getElementById("display-user-name");
  if (userEl) {
    userEl.textContent = localStorage.getItem("mercadinho_username") || "Gerente Admin";
  }

  // Active Sidebar Highlighting
  const sidebarItems = document.querySelectorAll(".sidebar-item");
  sidebarItems.forEach(item => {
    const viewName = item.getAttribute("data-view");
    
    // Check if the current page filename matches the sidebar view name
    if (page.startsWith(viewName)) {
      sidebarItems.forEach(i => i.classList.remove("active"));
      item.classList.add("active");
    }

    // Redirect to page when click
    item.addEventListener("click", (e) => {
      e.preventDefault();
      window.location.href = `${viewName}.html`;
    });
  });

  // Action button: "Nova Venda / Abrir Caixa" at bottom
  const newSaleBtn = document.getElementById("btn-sidebar-new-sale");
  if (newSaleBtn) {
    newSaleBtn.addEventListener("click", () => {
      window.location.href = "pos.html";
    });
  }

  // Mobile menu expand/collapse toggle
  const mobileToggle = document.getElementById("btn-mobile-toggle");
  const sidebar = document.getElementById("app-sidebar");
  if (mobileToggle && sidebar) {
    mobileToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      sidebar.classList.toggle("active");
    });

    document.addEventListener("click", (e) => {
      if (sidebar.classList.contains("active") && !sidebar.contains(e.target) && e.target !== mobileToggle) {
        sidebar.classList.remove("active");
      }
    });
  }

  // User Profile Popover toggle
  const profileBtn = document.getElementById("user-profile-btn");
  const profilePopover = document.getElementById("profile-popover");
  if (profileBtn && profilePopover) {
    profileBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      profilePopover.classList.toggle("active");
    });

    document.addEventListener("click", () => {
      profilePopover.classList.remove("active");
    });
  }

  // User Logout handlers
  const logoutBtn = document.getElementById("btn-popover-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      localStorage.removeItem("mercadinho_isLoggedIn");
      localStorage.removeItem("mercadinho_username");
      window.location.href = "login.html";
    });
  }

  // User popover settings shortcut
  const settingsShortBtn = document.getElementById("btn-popover-settings");
  if (settingsShortBtn) {
    settingsShortBtn.addEventListener("click", () => {
      window.location.href = "settings.html";
    });
  }

  // Stock critical checks and update notification icon count
  checkStockAlerts();
}

function checkStockAlerts() {
  const db = MercadinhoDB.data;
  const lowStockCount = db.products.filter(p => p.stock < 5).length;
  
  const badge = document.getElementById("notif-badge");
  const notifBtn = document.getElementById("btn-notifications");
  
  if (badge) {
    if (lowStockCount > 0) {
      badge.style.display = "block";
      badge.textContent = lowStockCount;
    } else {
      badge.style.display = "none";
    }
  }

  if (notifBtn) {
    notifBtn.onclick = (e) => {
      e.stopPropagation();
      if (lowStockCount > 0) {
        showToast(`Atenção: ${lowStockCount} produtos estão com estoque crítico (< 5 unidades)! Verifique o catálogo.`, "warning");
      } else {
        showToast("Tudo certo! Nenhum alerta de estoque crítico no momento.", "success");
      }
    };
  }
}

// Toast message framework
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type === "error" ? "toast-error" : type === "warning" ? "toast-warning" : ""}`;
  
  const icon = type === "error" 
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px; color: var(--red-500);"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>` 
    : type === "warning"
    ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px; color: var(--amber-500);"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" x2="12" y1="9" y2="13"/><line x1="12" x2="12.01" y1="17" y2="17"/></svg>`
    : `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px; color: var(--emerald-500);"><polyline points="20 6 9 17 4 12"/></svg>`;

  toast.innerHTML = `
    ${icon}
    <span style="font-size: 14px; font-weight: 500;">${message}</span>
  `;

  container.appendChild(toast);

  // Auto-hide after 5 seconds
  const hideToast = () => {
    toast.style.animation = "toastSlideOut 0.3s cubic-bezier(0.4, 0, 0.2, 1) forwards";
  };

  const handleAnimationEnd = (event) => {
    if (event.animationName === "toastSlideOut") {
      toast.remove();
      toast.removeEventListener("animationend", handleAnimationEnd);
    }
  };

  toast.addEventListener("animationend", handleAnimationEnd);
  setTimeout(hideToast, 5000);
}

// ============================================================================
// PAGE: LOGIN CONTROLLERS
// ============================================================================
function initLoginPage() {
  const form = document.getElementById("login-form");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const email = document.getElementById("login-email").value.trim();
    const pass = document.getElementById("login-password").value;

    if (email === "admin@mercadinho.com" && pass === "admin123") {
      localStorage.setItem("mercadinho_isLoggedIn", "true");
      localStorage.setItem("mercadinho_username", "Guilherme");
      
      // Flash a quick toast before redirects
      showToast("Acesso autorizado! Redirecionando...", "success");
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 1000);
    } else {
      showToast("Credenciais incorretas! Use admin@mercadinho.com / admin123", "error");
    }
  });
}

// ============================================================================
// PAGE: DASHBOARD CONTROLLERS
// ============================================================================
function initDashboardPage() {
  const db = MercadinhoDB.data;
  
  // 1. Calculate Metrics Values
  const today = new Date().toLocaleDateString("pt-BR");
  
  // Filter today transactions
  const todaySales = db.transactions.filter(t => t.time.includes("Hoje") && t.status === "Pago");
  const totalSalesTodayVal = todaySales.reduce((acc, t) => acc + t.value, 0);

  // Lucro mensal simulation: total transactions value * 40% margin
  const monthlyTotalVal = db.transactions.filter(t => t.status === "Pago").reduce((acc, t) => acc + t.value, 0);
  const totalProfitVal = monthlyTotalVal * 0.40;

  // Ticket médio calculation
  const ticketVal = todaySales.length > 0 ? (totalSalesTodayVal / todaySales.length) : 0;

  // Low stock warning list
  const lowStockCount = db.products.filter(p => p.stock < 5).length;

  // Render to DOM
  const kpiSalesValue = getElement("kpi-sales-value");
  const kpiProfitValue = getElement("kpi-profit-value");
  const kpiTicketValue = getElement("kpi-ticket-value");
  if (kpiSalesValue) kpiSalesValue.textContent = formatCurrency(totalSalesTodayVal);
  if (kpiProfitValue) kpiProfitValue.textContent = formatCurrency(totalProfitVal);
  if (kpiTicketValue) kpiTicketValue.textContent = formatCurrency(ticketVal);
  document.getElementById("kpi-low-stock-count").textContent = `${lowStockCount} ${lowStockCount === 1 ? 'item' : 'itens'}`;

  // Make low-stock card red or glowing if there are low stock items
  const lowStockCard = document.getElementById("kpi-low-stock-card");
  const lowStockSub = document.getElementById("low-stock-subtitle");
  if (lowStockCard && lowStockSub) {
    if (lowStockCount > 0) {
      lowStockCard.style.borderColor = "var(--red-500)";
      lowStockSub.textContent = "Atenção Necessária!";
      lowStockSub.style.color = "var(--red-500)";
    } else {
      lowStockCard.style.borderColor = "var(--border-color)";
      lowStockSub.textContent = "Estoque Saudável";
      lowStockSub.style.color = "var(--emerald-500)";
    }
  }

  // 2. Render SVG Sales trend chart (Last 7 days sales)
  renderSalesChart();

  // 3. Render Recent Transactions Table
  const tbody = document.getElementById("dashboard-transactions-table");
  if (tbody) {
    tbody.innerHTML = "";
    db.transactions.slice(0, 5).forEach(t => {
      const statusBadge = t.status === "Pago" 
        ? `<span class="badge-status badge-paid">Pago</span>`
        : `<span class="badge-status badge-pending">Pendente</span>`;
      
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <div style="font-weight:600;">${t.client}</div>
          <div style="font-size:11px; color:var(--text-muted);">${t.time} • ${t.type}</div>
        </td>
        <td style="font-weight:700; color:var(--text-primary);">R$ ${t.value.toFixed(2).replace(".", ",")}</td>
        <td>${statusBadge}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Shortcut links
  document.getElementById("btn-dashboard-go-sales").onclick = () => {
    window.location.href = "finance.html";
  };
}

function renderSalesChart() {
  const chartBox = document.getElementById("sales-trend-chart");
  if (!chartBox) return;

  // Let's draw 7 days values: [R$420, R$550, R$380, R$620, R$790, R$580, R$450]
  // With the 7th day (today) matching today's sales value
  const db = MercadinhoDB.data;
  const todayVal = db.transactions
    .filter(t => t.time.includes("Hoje") && t.status === "Pago")
    .reduce((acc, t) => acc + t.value, 0);

  const salesData = [450, 520, 380, 680, 810, 590, todayVal > 0 ? todayVal : 150];
  const daysLabels = ["Sex", "Sáb", "Dom", "Seg", "Ter", "Qua", "Qui (Hoje)"];
  
  const maxVal = Math.max(...salesData, 900); // Chart scale height
  
  let gridLines = "";
  // Draw horizontal dashed grid lines
  for (let i = 1; i <= 4; i++) {
    const yVal = 240 - (i * 50);
    const labelVal = Math.round((i * maxVal) / 4);
    gridLines += `
      <line x1="40" y1="${yVal}" x2="95%" y2="${yVal}" class="chart-grid-line" />
      <text x="5" y="${yVal + 4}" class="chart-text">${labelVal}</text>
    `;
  }

  let bars = "";
  const containerWidth = chartBox.clientWidth || 500;
  const paddingX = 50;
  const usableWidth = containerWidth - paddingX - 20;
  const spacing = usableWidth / 7;

  salesData.forEach((val, index) => {
    const xPos = paddingX + (index * spacing) + 10;
    const barHeight = (val / maxVal) * 180; // max bar height 180px
    const yPos = 220 - barHeight;

    bars += `
      <g>
        <rect x="${xPos}" y="${yPos}" width="30" height="${barHeight}" class="chart-bar" />
        <text x="${xPos + 15}" y="238" text-anchor="middle" class="chart-text" style="font-weight: 500;">${daysLabels[index]}</text>
        <text x="${xPos + 15}" y="${yPos - 8}" text-anchor="middle" class="chart-text" style="font-weight: 700; fill: var(--text-primary); opacity: 0; transition: opacity 0.2s;" class="hover-label">R$ ${Math.round(val)}</text>
      </g>
    `;
  });

  chartBox.innerHTML = `
    <svg class="chart-svg" width="100%" height="260">
      ${gridLines}
      <line x1="40" y1="220" x2="95%" y2="220" class="chart-axis-line" />
      ${bars}
    </svg>
  `;

  // Attach hover styles dynamic visibility via JavaScript/CSS
  const groups = chartBox.querySelectorAll("g");
  groups.forEach(g => {
    const rect = g.querySelector("rect");
    const valText = g.querySelectorAll("text")[1];
    
    g.addEventListener("mouseenter", () => {
      valText.style.opacity = "1";
    });
    g.addEventListener("mouseleave", () => {
      valText.style.opacity = "0";
    });
  });
}

// ============================================================================
// Products page logic moved to js/products.js
// ============================================================================

// ============================================================================
// PAGE: INVENTORY MOVEMENT CONTROLLERS
// ============================================================================
function initInventoryPage() {
  const db = MercadinhoDB.data;
  const list = document.getElementById("inventory-logs-list");
  if (!list) return;

  list.innerHTML = "";

  if (db.inventory_logs.length === 0) {
    list.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--text-secondary);">
        Nenhuma movimentação registrada no histórico.
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();
  db.inventory_logs.forEach(log => {
    const badgeClass = log.type === "Entrada" ? "badge-in" : "badge-out";
    const qtyPrefix = log.qty > 0 ? `+${log.qty}` : log.qty;

    const row = document.createElement("div");
    row.className = "log-item";
    row.innerHTML = `
      <div class="log-info">
        <span class="log-badge-action ${badgeClass}">${log.type.toUpperCase()}</span>
        <div>
          <div class="log-text"><strong>${log.name}</strong> (${log.sku})</div>
          <div class="log-time">Motivo: ${log.reason} • Resp: ${log.operator}</div>
        </div>
      </div>
      <div style="text-align: right;">
        <div style="font-weight: 700; font-size: 16px; color: ${log.qty > 0 ? 'var(--emerald-500)' : 'var(--red-500)'}">${qtyPrefix} un</div>
        <div style="font-size: 11px; color: var(--text-muted);">${log.date}</div>
      </div>
    `;
    fragment.appendChild(row);
  });

  list.appendChild(fragment);
}

// ============================================================================
// PAGE: FINANCE & LEDGER CONTROLLERS
// ============================================================================
function initFinancePage() {
  const db = MercadinhoDB.data;
  
  // 1. Balance Indicators
  const { totalSalesVal, totalExpenseVal, netBalanceVal } = calculateFinanceSummary(db);

  const finKpiEntries = getElement("fin-kpi-entries");
  const finKpiExpenses = getElement("fin-kpi-expenses");
  const balanceEl = getElement("fin-kpi-balance");

  if (finKpiEntries) finKpiEntries.textContent = formatCurrency(totalSalesVal);
  if (finKpiExpenses) finKpiExpenses.textContent = formatCurrency(totalExpenseVal);
  if (balanceEl) {
    balanceEl.textContent = formatCurrency(balanceNetVal);
    balanceEl.style.color = balanceNetVal >= 0 ? "var(--emerald-500)" : "var(--red-500)";
  }

  // 2. Render Financial Ledger table
  const tbody = document.getElementById("finance-ledger-body");
  if (!tbody) return;

  tbody.innerHTML = "";

  // Combine transactions and costs logs chronologically
  let ledgerItems = [];
  
  // Add positive cash from transactions
  db.transactions.forEach(t => {
    ledgerItems.push({
      date: t.time.includes("Hoje") ? new Date().toLocaleDateString("pt-BR") : "08/07/2026",
      desc: `Venda registrada no Caixa - Terminal #01 (Doc #${t.id})`,
      type: "Entrada",
      val: t.value
    });
  });

  // Add cost outputs from logs
  db.inventory_logs.forEach(log => {
    if (log.type === "Entrada" && !log.reason.includes("Ajuste")) {
      const prod = db.products.find(p => p.sku === log.sku);
      const price = prod ? prod.price : 10;
      const cost = log.qty * price * 0.60;
      
      ledgerItems.push({
        date: log.date.split(" ")[0],
        desc: `Compra de estoque fornecedor: ${log.name}`,
        type: "Saída",
        val: cost
      });
    }
  });

  // Render list
  if (ledgerItems.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align:center; padding:30px; color:var(--text-secondary)">
          Nenhum lançamento no extrato financeiro.
        </td>
      </tr>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();
  ledgerItems.forEach(item => {
    const isEntry = item.type === "Entrada";
    const typeBadge = isEntry 
      ? `<span class="badge-status badge-paid">Crédito (+)</span>`
      : `<span class="badge-status badge-pending" style="color: var(--red-500); background-color: var(--red-50);">Débito (-)</span>`;

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${item.date}</td>
      <td style="font-weight: 500;">${item.desc}</td>
      <td>${typeBadge}</td>
      <td style="font-weight: 700; color: ${isEntry ? 'var(--emerald-500)' : 'var(--red-500)'}">
        ${isEntry ? '+' : '-'} R$ ${item.val.toFixed(2).replace(".", ",")}
      </td>
    `;
    fragment.appendChild(tr);
  });

  tbody.appendChild(fragment);
}

// ============================================================================
// PAGE: REPORTS GENERATION CONTROLLERS
// ============================================================================
function initReportsPage() {
  const form = document.getElementById("report-generator-form");
  if (!form) return;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const db = MercadinhoDB.data;
    const type = document.getElementById("report-type").value;
    const format = document.querySelector('input[name="report-format"]:checked').value;

    showToast("Gerando arquivo do relatório... Aguarde", "warning");

    let fileContent = "";
    let filename = `relatorio_${type}_${new Date().toLocaleDateString("pt-BR").replace(/\//g, "_")}`;
    let mimeType = "";

    if (format === "xls") {
        filename += ".csv";
        mimeType = "text/csv;charset=utf-8;";
        // BOM (Byte Order Mark) for Excel compatibility in PT-BR
        fileContent = "\ufeff";

        if (type === "vendas") {
          fileContent += "ID da Venda;Cliente;Data/Hora;Valor;Status;Tipo Pagamento\r\n";
          db.transactions.forEach(t => {
            fileContent += `${t.id};${t.client};${t.time};R$ ${t.value.toFixed(2).replace(".", ",")};${t.status};${t.type}\r\n`;
          });
        } else if (type === "estoque") {
          fileContent += "ID;SKU;Nome;Categoria;Preço Unitário;Estoque Atual;Estoque Máximo;Valor em Estoque\r\n";
          db.products.forEach(p => {
            const valuation = p.price * p.stock;
            fileContent += `${p.id};${p.sku};${p.name};${p.category};R$ ${p.price.toFixed(2).replace(".", ",")};${p.stock};${p.maxStock};R$ ${valuation.toFixed(2).replace(".", ",")}\r\n`;
          });
        } else if (type === "dre") {
          const totalSalesVal = db.transactions.filter(t => t.status === "Pago").reduce((acc, t) => acc + t.value, 0);
          const goodsCostVal = totalSalesVal * 0.60;
          let customPurchaseCostVal = 0;
          db.inventory_logs.forEach(log => {
            if (log.type === "Entrada" && !log.reason.includes("Ajuste")) {
              const prod = db.products.find(p => p.sku === log.sku);
              const price = prod ? prod.price : 10;
              customPurchaseCostVal += log.qty * price * 0.60;
            }
          });
          const totalExpenseVal = goodsCostVal + (customPurchaseCostVal * 0.1);
          const balanceNetVal = totalSalesVal - totalExpenseVal;

          fileContent += "MERCADINHO DO BAIRRO LTDA\r\n";
          fileContent += "DRE - Demonstrativo de Resultados do Exercício\r\n\r\n";
          fileContent += "Indicador Financeiro;Valor\r\n";
          fileContent += `Entradas Brutas (Faturamento);R$ ${totalSalesVal.toFixed(2).replace(".", ",")}\r\n`;
          fileContent += `Saídas Estimadas (Custos);R$ ${totalExpenseVal.toFixed(2).replace(".", ",")}\r\n`;
          fileContent += `Balanço Líquido (Lucro Estimado);R$ ${balanceNetVal.toFixed(2).replace(".", ",")}\r\n`;
        }
      } else {
        // PDF Option - download a print-friendly HTML document
        filename += ".html";
        mimeType = "text/html;charset=utf-8;";

        let title = "";
        let dataRows = "";

        if (type === "vendas") {
          title = "Relatório de Fechamento de Vendas";
          let tableRows = "";
          db.transactions.forEach(t => {
            tableRows += `
              <tr>
                <td>#${t.id}</td>
                <td>${t.client}</td>
                <td>${t.time}</td>
                <td>R$ ${t.value.toFixed(2).replace(".", ",")}</td>
                <td><span style="padding: 2px 8px; border-radius: 12px; font-size:12px; font-weight:600; background: ${t.status === "Pago" ? '#ecfdf5; color:#10b981;' : '#fffbeb; color:#d97706;'}">${t.status}</span></td>
                <td>${t.type}</td>
              </tr>
            `;
          });
          dataRows = `
            <table>
              <thead>
                <tr>
                  <th>ID da Venda</th>
                  <th>Cliente</th>
                  <th>Data/Hora</th>
                  <th>Valor</th>
                  <th>Status</th>
                  <th>Pagamento</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows}
              </tbody>
            </table>
          `;
        } else if (type === "estoque") {
          title = "Relatório de Inventário & Valoração";
          let tableRows = "";
          db.products.forEach(p => {
            const val = p.price * p.stock;
            tableRows += `
              <tr>
                <td>#${p.id}</td>
                <td>${p.sku}</td>
                <td><strong>${p.name}</strong></td>
                <td>${p.category}</td>
                <td>R$ ${p.price.toFixed(2).replace(".", ",")}</td>
                <td style="color: ${p.stock < 5 ? '#ef4444; font-weight:700;' : 'inherit'};">${p.stock} un</td>
                <td>R$ ${val.toFixed(2).replace(".", ",")}</td>
              </tr>
            `;
          });
          dataRows = `
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>SKU</th>
                  <th>Nome do Produto</th>
                  <th>Categoria</th>
                  <th>Preço Unitário</th>
                  <th>Estoque Atual</th>
                  <th>Valor Total</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows}
              </tbody>
            </table>
          `;
        } else if (type === "dre") {
          title = "Demonstrativo de Resultados do Exercício (DRE)";
          const { totalSalesVal, totalExpenseVal, netBalanceVal } = calculateFinanceSummary(db);

          dataRows = `
            <div style="max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
              <div style="background: #10b981; color: white; padding: 16px; font-weight: bold; text-align: center; font-size:18px;">
                Resumo de Demonstrativo
              </div>
              <div style="padding: 20px;">
                <div style="display:flex; justify-content:space-between; padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-size: 15px;">
                  <span>Faturamento Bruto (Receitas):</span>
                  <span style="color: #10b981; font-weight: bold;">R$ ${totalSalesVal.toFixed(2).replace(".", ",")}</span>
                </div>
                <div style="display:flex; justify-content:space-between; padding: 12px 0; border-bottom: 1px solid #e2e8f0; font-size: 15px;">
                  <span>Custo Mercadorias / Despesas:</span>
                  <span style="color: #ef4444; font-weight: bold;">- R$ ${totalExpenseVal.toFixed(2).replace(".", ",")}</span>
                </div>
                <div style="display:flex; justify-content:space-between; padding: 16px 0 0 0; font-size: 18px; font-weight: bold;">
                  <span>Lucro Líquido:</span>
                  <span style="color: ${balanceNetVal >= 0 ? '#10b981' : '#ef4444'}">R$ ${balanceNetVal.toFixed(2).replace('.', ',')}</span>
                </div>
              </div>
            </div>
          `;
        }

        fileContent = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #1e293b; background: #f8fafc; }
    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #10b981; padding-bottom: 20px; }
    h1 { margin: 0 0 8px 0; color: #0f172a; font-size: 24px; }
    .meta { font-size: 13px; color: #64748b; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); }
    th { background: #10b981; color: white; text-align: left; padding: 12px 16px; font-weight: 600; font-size:14px; }
    td { padding: 12px 16px; border-bottom: 1px solid #e2e8f0; font-size:14px; }
    tr:last-child td { border-bottom: none; }
    .print-btn { display: block; margin: 30px auto; padding: 12px 24px; background: #10b981; color: white; border: none; border-radius: 6px; font-weight: 600; cursor: pointer; font-size:15px; }
    @media print { .print-btn { display: none; } body { background: white; padding: 0; } }
  </style>
</head>
<body>
  <div class="header">
    <h1>${title}</h1>
    <div class="meta">
      <strong>Estabelecimento:</strong> ${db.settings.storeName} | CNPJ: ${db.settings.cnpj}<br>
      <strong>Data de Emissão:</strong> ${new Date().toLocaleString("pt-BR")}<br>
      <strong>Operador Responsável:</strong> ${localStorage.getItem("mercadinho_username") || "Guilherme"}
    </div>
  </div>
  
  ${dataRows}
  
  <button class="print-btn" onclick="window.print()">Imprimir / Salvar em PDF</button>
</body>
</html>`;
      }

      // Trigger download
      const blob = new Blob([fileContent], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      showToast(`Relatório baixado: ${filename}`, "success");
    });
}

// ============================================================================
// PAGE: CONFIGURATION SETTINGS CONTROLLERS
// ============================================================================
function initSettingsPage() {
  const db = MercadinhoDB.data;
  const form = document.getElementById("settings-form");
  if (!form) return;

  const storeInput = document.getElementById("setting-store-name");
  const cnpjInput = document.getElementById("setting-cnpj");
  const currencySelect = document.getElementById("setting-currency");
  const termInput = document.getElementById("setting-terminal-name");
  const icmsInput = document.getElementById("setting-icms-rate");

  if (storeInput) storeInput.value = db.settings.storeName;
  if (cnpjInput) cnpjInput.value = db.settings.cnpj;
  if (currencySelect) currencySelect.value = db.settings.currency || "brl";
  if (termInput) termInput.value = db.settings.terminalName;
  if (icmsInput) icmsInput.value = db.settings.icmsRate;

  const btnLight = document.getElementById("settings-theme-light");
  const btnDark = document.getElementById("settings-theme-dark");

  if (btnLight && btnDark) {
    btnLight.onclick = () => applyTheme("light");
    btnDark.onclick = () => applyTheme("dark");
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (storeInput) db.settings.storeName = storeInput.value.trim();
    if (cnpjInput) db.settings.cnpj = cnpjInput.value.trim();
    if (termInput) db.settings.terminalName = termInput.value.trim();
    if (icmsInput) db.settings.icmsRate = parseInt(icmsInput.value, 10) || db.settings.icmsRate;
    if (currencySelect) db.settings.currency = currencySelect.value;

    MercadinhoDB.save(db);
    showToast("Configurações salvas com sucesso!", "success");
  });
}