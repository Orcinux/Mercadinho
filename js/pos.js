let activeCart = [];

function initPOSPage() {
  const db = MercadinhoDB.data;
  activeCart = [];

  renderPOSCatalog("all");

  const posGrid = document.getElementById("pos-products-grid");
  if (posGrid) {
    posGrid.addEventListener("click", (event) => {
      const card = event.target.closest(".product-card");
      if (!card) return;
      const productId = Number(card.dataset.productId);
      const product = db.products.find((item) => item.id === productId);
      if (!product) return;
      if (product.stock === 0) {
        showToast("Produto indisponível no estoque!", "error");
        return;
      }
      addToCart(product);
    });
  }

  const filterBtns = document.querySelectorAll("#pos-category-filters .btn-filter");
  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      renderPOSCatalog(btn.getAttribute("data-category"));
    });
  });

  const searchInput = document.getElementById("global-search");
  if (searchInput) {
    searchInput.placeholder = "Filtrar catálogo de produtos...";
    const debouncedRender = debounce(() => {
      const activeCat = getActivePOSCategory();
      renderPOSCatalog(activeCat, searchInput.value.trim());
    }, 150);
    searchInput.addEventListener("input", debouncedRender);
  }

  const paymentBtns = document.querySelectorAll("#pos-payment-selector .btn-payment");
  const checkoutBtn = document.getElementById("btn-finalize-sale");
  paymentBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      paymentBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const method = btn.getAttribute("data-method");
      if (checkoutBtn) {
        checkoutBtn.textContent = `Finalizar Venda (${method})`;
      }
    });
  });

  const clearCartBtn = document.getElementById("btn-clear-cart");
  if (clearCartBtn) {
    clearCartBtn.onclick = () => {
      if (activeCart.length > 0) {
        activeCart = [];
        updatePOSCartUI();
        showToast("Carrinho esvaziado.", "info");
      }
    };
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", finalizeSaleCheckout);
  }

  const closeReceiptBtn = document.getElementById("btn-close-receipt-modal");
  const nextSaleBtn = document.getElementById("btn-next-sale");
  const printReceiptBtn = document.getElementById("btn-print-receipt");
  if (closeReceiptBtn) closeReceiptBtn.onclick = closeReceiptModal;
  if (nextSaleBtn) nextSaleBtn.onclick = closeReceiptModal;
  if (printReceiptBtn) {
    printReceiptBtn.onclick = () => {
      alert("Simulando impressão térmica do comprovante fiscal...");
    };
  }
}

function renderPOSCatalog(category, searchQuery = "") {
  const db = MercadinhoDB.data;
  const grid = document.getElementById("pos-products-grid");
  if (!grid) return;

  grid.innerHTML = "";

  const lowerQuery = searchQuery.toLowerCase();
  let filtered = db.products;
  if (category !== "all") {
    filtered = filtered.filter((p) => p.category === category);
  }
  if (lowerQuery !== "") {
    filtered = filtered.filter((p) => p.name.toLowerCase().includes(lowerQuery) || p.sku.toLowerCase().includes(lowerQuery));
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-secondary);">
        Nenhum produto encontrado com estes critérios.
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((p) => {
    let stockClass = "stock-safe";
    let stockLabel = `${p.stock} un`;
    if (p.stock === 0) {
      stockClass = "stock-danger";
      stockLabel = "Esgotado";
    } else if (p.stock < 5) {
      stockClass = "stock-warning";
      stockLabel = `Apenas ${p.stock}`;
    }

    const card = document.createElement("div");
    card.className = "product-card";
    card.dataset.productId = p.id;
    card.innerHTML = `
      <div class="product-card-img-wrapper">
        <img class="product-card-img" src="./assets/${p.image}" alt="${p.name}" loading="lazy">
        <span class="product-card-stock ${stockClass}">${stockLabel}</span>
      </div>
      <div class="product-card-body">
        <span class="product-card-cat">${p.category}</span>
        <h3 class="product-card-name">${p.name}</h3>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:auto;">
          <span class="product-card-price">${formatCurrency(p.price)}</span>
          <span style="font-size:11px; color:var(--text-muted);">SKU: ${p.sku}</span>
        </div>
      </div>
    `;

    fragment.appendChild(card);
  });

  grid.appendChild(fragment);
}

function addToCart(product) {
  const existing = activeCart.find((item) => item.product.id === product.id);
  const currentQtyInCart = existing ? existing.quantity : 0;

  if (currentQtyInCart >= product.stock) {
    showToast(`Limite máximo atingido! Apenas ${product.stock} unidades em estoque.`, "error");
    return;
  }

  if (existing) {
    existing.quantity += 1;
  } else {
    activeCart.push({ product, quantity: 1 });
  }

  updatePOSCartUI();
  showToast(`+1 ${product.name} adicionado.`, "success");
}

function updatePOSCartUI() {
  const container = getElement("cart-items-container");
  const countBadge = getElement("cart-count-badge");
  const checkoutBtn = getElement("btn-finalize-sale");
  if (!container) return;

  container.innerHTML = "";

  if (activeCart.length === 0) {
    container.innerHTML = `
      <div class="cart-empty">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
        <p>Carrinho Vazio.<br>Clique nos produtos do catálogo para adicionar itens.</p>
      </div>
    `;
    if (countBadge) countBadge.textContent = "0";
    if (checkoutBtn) checkoutBtn.disabled = true;

    const summarySubtotal = getElement("summary-subtotal");
    const summaryTaxes = getElement("summary-taxes");
    const summaryTotal = getElement("summary-total");

    if (summarySubtotal) summarySubtotal.textContent = formatCurrency(0);
    if (summaryTaxes) summaryTaxes.textContent = formatCurrency(0);
    if (summaryTotal) summaryTotal.textContent = formatCurrency(0);
    return;
  }

  const db = MercadinhoDB.data;
  const icmsRate = db.settings.icmsRate || 8;

  let totalItemsCount = 0;
  let subtotal = 0;
  const fragment = document.createDocumentFragment();

  activeCart.forEach((item) => {
    totalItemsCount += item.quantity;
    const itemTotalVal = item.product.price * item.quantity;
    subtotal += itemTotalVal;

    const row = document.createElement("div");
    row.className = "cart-item";
    row.innerHTML = `
      <div class="cart-item-info">
        <span class="cart-item-name">${item.product.name}</span>
        <span class="cart-item-price-unit">${formatCurrency(item.product.price)}</span>
      </div>

      <div class="cart-item-qty-control">
        <button class="btn-qty btn-minus">-</button>
        <input type="text" class="qty-input" value="${item.quantity}" readonly>
        <button class="btn-qty btn-plus">+</button>
      </div>

      <span class="cart-item-total">${formatCurrency(itemTotalVal)}</span>

      <button class="btn-remove-item" aria-label="Remover">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px; height:16px;"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
      </button>
    `;

    const btnPlus = row.querySelector(".btn-plus");
    const btnMinus = row.querySelector(".btn-minus");
    const btnRemove = row.querySelector(".btn-remove-item");

    if (btnPlus) {
      btnPlus.onclick = () => {
        if (item.quantity >= item.product.stock) {
          showToast("Limite de estoque atingido!", "error");
          return;
        }
        item.quantity += 1;
        updatePOSCartUI();
      };
    }

    if (btnMinus) {
      btnMinus.onclick = () => {
        if (item.quantity > 1) {
          item.quantity -= 1;
        } else {
          activeCart = activeCart.filter((i) => i.product.id !== item.product.id);
        }
        updatePOSCartUI();
      };
    }

    if (btnRemove) {
      btnRemove.onclick = () => {
        activeCart = activeCart.filter((i) => i.product.id !== item.product.id);
        updatePOSCartUI();
        showToast("Item removido do carrinho.", "info");
      };
    }

    fragment.appendChild(row);
  });

  container.appendChild(fragment);

  const tax = subtotal * (icmsRate / 100);
  const total = subtotal + tax;

  if (countBadge) countBadge.textContent = totalItemsCount;
  if (checkoutBtn) checkoutBtn.disabled = false;

  const summarySubtotal = getElement("summary-subtotal");
  const summaryTaxes = getElement("summary-taxes");
  const summaryTotal = getElement("summary-total");

  if (summarySubtotal) summarySubtotal.textContent = formatCurrency(subtotal);
  if (summaryTaxes) summaryTaxes.textContent = formatCurrency(tax);
  if (summaryTotal) summaryTotal.textContent = formatCurrency(total);
}

function finalizeSaleCheckout() {
  if (activeCart.length === 0) return;

  const db = MercadinhoDB.data;
  const activePaymentButton = document.querySelector("#pos-payment-selector .btn-payment.active") || document.querySelector("#pos-payment-selector .btn-payment");
  const method = activePaymentButton ? activePaymentButton.getAttribute("data-method") : "dinheiro";
  const branchSelect = getElement("branch-selector");
  const branchName = branchSelect ? branchSelect.value : "matriz";
  const operatorName = localStorage.getItem("mercadinho_username") || "Admin";

  const icmsRate = db.settings.icmsRate || 8;
  let subtotal = 0;
  const txId = db.transactions.length > 0 ? Math.max(...db.transactions.map((t) => t.id)) + 1 : 1001;

  activeCart.forEach((item) => {
    const dbProduct = db.products.find((p) => p.id === item.product.id);
    if (dbProduct) {
      dbProduct.stock = Math.max(0, dbProduct.stock - item.quantity);
      subtotal += dbProduct.price * item.quantity;

      db.inventory_logs.unshift({
        id: db.inventory_logs.length + 1,
        sku: dbProduct.sku,
        name: dbProduct.name,
        qty: -item.quantity,
        type: "Saída",
        date: new Date().toLocaleString("pt-BR"),
        reason: `Venda PDV #${txId}`,
        operator: operatorName
      });
    }
  });

  const tax = subtotal * (icmsRate / 100);
  const grandTotal = subtotal + tax;

  const timeNow = new Date();
  const timeLabel = `Hoje, ${String(timeNow.getHours()).padStart(2, "0")}:${String(timeNow.getMinutes()).padStart(2, "0")}`;

  db.transactions.unshift({
    id: txId,
    client: "Consumidor Geral",
    time: timeLabel,
    value: grandTotal,
    status: "Pago",
    type: method
  });

  MercadinhoDB.save(db);
  renderReceiptPaperHTML(txId, method, subtotal, tax, grandTotal, operatorName, branchName);

  const modal = document.getElementById("modal-receipt");
  if (modal) modal.classList.add("active");

  activeCart = [];
  updatePOSCartUI();
  renderPOSCatalog("all");
  checkStockAlerts();
}

function renderReceiptPaperHTML(txId, method, subtotal, tax, grandTotal, operator, branch) {
  const receiptEl = document.getElementById("receipt-paper-content");
  if (!receiptEl) return;

  const db = MercadinhoDB.data;
  const store = db.settings;

  let itemsLines = "";
  activeCart.forEach((item) => {
    const itemTotalVal = item.product.price * item.quantity;
    itemsLines += `
<div class="receipt-line">
  <span>${item.product.name.substring(0, 20)} x${item.quantity}</span>
  <span>${formatCurrency(itemTotalVal)}</span>
</div>`;
  });

  receiptEl.innerHTML = `
    <div style="text-align: center; font-weight: bold; margin-bottom: 8px;">
      ${store.storeName.toUpperCase()}<br>
      CNPJ: ${store.cnpj}<br>
      ${store.address}
    </div>
    <div class="receipt-divider"></div>
    <div class="receipt-line">
      <span>DOC: VENDA FISCAL SIMULADA</span>
      <span>Nº ${txId}</span>
    </div>
    <div class="receipt-line">
      <span>DATA: ${new Date().toLocaleDateString("pt-BR")}</span>
      <span>HORA: ${new Date().toLocaleTimeString("pt-BR")}</span>
    </div>
    <div class="receipt-line">
      <span>FILIAL: ${branch.toUpperCase()}</span>
      <span>TERM: ${store.terminalName}</span>
    </div>
    <div class="receipt-divider"></div>
    <div style="font-weight: bold; margin-bottom: 8px;">ITENS:</div>
    ${itemsLines}
    <div class="receipt-divider"></div>
    <div class="receipt-line">
      <span>SUBTOTAL:</span>
      <span>R$ ${subtotal.toFixed(2).replace(".", ",")}</span>
    </div>
    <div class="receipt-line">
      <span>TRIBUTOS ESTIMADOS (${store.icmsRate}%):</span>
      <span>R$ ${tax.toFixed(2).replace(".", ",")}</span>
    </div>
    <div class="receipt-divider"></div>
    <div class="receipt-total">
      <span>TOTAL PAGO:</span>
      <span>R$ ${grandTotal.toFixed(2).replace(".", ",")}</span>
    </div>
    <div class="receipt-divider"></div>
    <div class="receipt-line">
      <span>FORMA PGTO:</span>
      <span>${method.toUpperCase()}</span>
    </div>
    <div class="receipt-line" style="margin-top: 8px; font-size:11px;">
      <span>OPERADOR: ${operator}</span>
      <span>MERCADINHO V1.0</span>
    </div>
  `;
}

function closeReceiptModal() {
  const modal = document.getElementById("modal-receipt");
  if (modal) modal.classList.remove("active");
}

window.initPOSPage = initPOSPage;
