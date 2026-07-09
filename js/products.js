function initProductsPage() {
  renderProductsTable();

  const addBtn = document.getElementById("btn-new-product");
  const modal = document.getElementById("modal-product");
  const closeModalBtn = document.getElementById("btn-close-product-modal");
  const cancelModalBtn = document.getElementById("btn-cancel-product-modal");

  if (addBtn && modal) {
    addBtn.addEventListener("click", () => {
      document.getElementById("product-form").reset();
      document.getElementById("prod-id").value = "";
      document.getElementById("modal-product-title").textContent = "Adicionar Novo Produto";
      modal.classList.add("active");
    });
  }

  const hideModal = () => {
    if (modal) modal.classList.remove("active");
  };

  if (closeModalBtn) closeModalBtn.onclick = hideModal;
  if (cancelModalBtn) cancelModalBtn.onclick = hideModal;

  const form = document.getElementById("product-form");
  if (form) {
    form.addEventListener("submit", saveProductHandler);
  }

  const searchInput = document.getElementById("prod-search-input");
  const catFilter = document.getElementById("prod-filter-category");
  const stockFilter = document.getElementById("prod-filter-stock");

  const runFilters = () => {
    const q = searchInput ? searchInput.value.trim() : "";
    const cat = catFilter ? catFilter.value : "all";
    const stock = stockFilter ? stockFilter.value : "all";
    renderProductsTable(q, cat, stock);
  };

  const debouncedRunFilters = debounce(runFilters, 150);
  if (searchInput) searchInput.addEventListener("input", debouncedRunFilters);
  if (catFilter) catFilter.addEventListener("change", runFilters);
  if (stockFilter) stockFilter.addEventListener("change", runFilters);
}

function renderProductsTable(query = "", category = "all", stockLevel = "all") {
  const db = MercadinhoDB.data;
  const tbody = document.getElementById("products-table-body");
  if (!tbody) return;

  tbody.innerHTML = "";

  const lowerQuery = query.toLowerCase();
  const filtered = [];
  const totalItemsVal = db.products.length;
  let totalLowStockVal = 0;
  let totalValuationVal = 0;

  db.products.forEach((p) => {
    totalLowStockVal += p.stock < 5 ? 1 : 0;
    totalValuationVal += p.price * p.stock;

    if (category !== "all" && p.category !== category) return;
    if (lowerQuery !== "" && !(p.name.toLowerCase().includes(lowerQuery) || p.sku.toLowerCase().includes(lowerQuery))) return;

    if (stockLevel !== "all") {
      if (stockLevel === "safe" && p.stock < 15) return;
      if (stockLevel === "warning" && !(p.stock >= 5 && p.stock < 15)) return;
      if (stockLevel === "danger" && p.stock >= 5) return;
    }

    filtered.push(p);
  });

  const kpiTotal = document.getElementById("prod-kpi-total-items");
  const kpiLow = document.getElementById("prod-kpi-low-stock");
  const kpiValuation = document.getElementById("prod-kpi-valuation");

  if (kpiTotal) kpiTotal.textContent = totalItemsVal;
  if (kpiLow) kpiLow.textContent = totalLowStockVal;
  if (kpiValuation) kpiValuation.textContent = `R$ ${totalValuationVal.toFixed(2).replace(".", ",")}`;

  if (filtered.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 30px; color: var(--text-secondary);">
          Nenhum produto cadastrado com esses filtros.
        </td>
      </tr>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();
  filtered.forEach((p) => {
    const percentage = Math.min(100, Math.round((p.stock / p.maxStock) * 100));
    let barColorClass = "fill-safe";
    if (p.stock < 5) {
      barColorClass = "fill-danger";
    } else if (p.stock < 15) {
      barColorClass = "fill-warning";
    }

    let catClass = "cat-geral";
    const catLower = p.category.toLowerCase();
    if (catLower.includes("bebida")) catClass = "cat-bebidas";
    else if (catLower.includes("padaria")) catClass = "cat-padaria";
    else if (catLower.includes("laticinio") || catLower.includes("laticínio")) catClass = "cat-laticinios";
    else if (catLower.includes("horti")) catClass = "cat-hortifruti";
    else if (catLower.includes("despensa") || catLower.includes("mercearia")) catClass = "cat-despensa";

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>
        <img class="product-thumb" src="./assets/${p.image}" alt="${p.name}" loading="lazy">
      </td>
      <td>
        <div style="font-weight:600; color:var(--text-primary);">${p.name}</div>
        <div class="product-sku">SKU: ${p.sku}</div>
      </td>
      <td>
        <span class="badge-category ${catClass}">${p.category}</span>
      </td>
      <td style="font-weight:600;">R$ ${p.price.toFixed(2).replace(".", ",")}</td>
      <td>
        <div class="stock-progress-container">
          <div class="stock-progress-text">${p.stock} / ${p.maxStock} un (${percentage}%)</div>
          <div class="stock-progress-bar-track">
            <div class="stock-progress-bar-fill ${barColorClass}" style="width: ${percentage}%"></div>
          </div>
        </div>
      </td>
      <td>
        <div class="action-buttons">
          <button class="btn-action edit" aria-label="Editar" onclick="editProduct(${p.id})">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px; height:16px;"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </button>
          <button class="btn-action delete" aria-label="Excluir" onclick="deleteProduct(${p.id})">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:16px; height:16px;"><path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
          </button>
        </div>
      </td>
    `;
    fragment.appendChild(tr);
  });

  tbody.appendChild(fragment);
}

function saveProductHandler(e) {
  e.preventDefault();
  const db = MercadinhoDB.data;

  const prodIdEl = getElement("prod-id");
  const prodNameEl = getElement("prod-name");
  const prodSkuEl = getElement("prod-sku");
  const prodCategoryEl = getElement("prod-category");
  const prodPriceEl = getElement("prod-price");
  const prodStockEl = getElement("prod-stock");
  const prodImageEl = getElement("prod-image");

  const idVal = prodIdEl ? prodIdEl.value : "";
  const name = prodNameEl ? prodNameEl.value.trim() : "";
  const sku = prodSkuEl ? prodSkuEl.value.trim().toUpperCase() : "";
  const category = prodCategoryEl ? prodCategoryEl.value : "";
  const price = parseFloat(prodPriceEl ? prodPriceEl.value : "0");
  const stock = parseInt(prodStockEl ? prodStockEl.value : "0", 10);
  const image = prodImageEl ? prodImageEl.value : "";
  const operatorName = localStorage.getItem("mercadinho_username") || "Admin";

  if (!name || !sku || !category) {
    showToast("Preencha nome, SKU e categoria do produto.", "error");
    return;
  }

  if (isNaN(price) || price <= 0) {
    showToast("Informe um preço válido para o produto.", "error");
    return;
  }

  if (isNaN(stock) || stock < 0) {
    showToast("Informe um estoque válido para o produto.", "error");
    return;
  }

  if (!idVal) {
    const skuConflict = db.products.find((p) => p.sku === sku);
    if (skuConflict) {
      showToast(`SKU ${sku} já cadastrado em outro produto!`, "error");
      return;
    }
  }

  if (idVal) {
    const pId = parseInt(idVal, 10);
    const item = db.products.find((p) => p.id === pId);
    if (item) {
      const oldStock = item.stock;
      item.name = name;
      item.sku = sku;
      item.category = category;
      item.price = price;
      item.stock = stock;
      item.image = image;

      const diff = stock - oldStock;
      if (diff !== 0) {
        db.inventory_logs.unshift({
          id: db.inventory_logs.length + 1,
          sku: item.sku,
          name: item.name,
          qty: diff,
          type: diff > 0 ? "Entrada" : "Saída",
          date: new Date().toLocaleString("pt-BR"),
          reason: "Ajuste manual no cadastro",
          operator: operatorName
        });
      }
      showToast("Produto atualizado com sucesso!", "success");
    }
  } else {
    const newId = db.products.length > 0 ? Math.max(...db.products.map((p) => p.id)) + 1 : 1;
    const newProduct = {
      id: newId,
      name,
      sku,
      category,
      price,
      stock,
      maxStock: stock > 30 ? stock * 2 : 50,
      image
    };

    db.products.push(newProduct);

    db.inventory_logs.unshift({
      id: db.inventory_logs.length + 1,
      sku,
      name,
      qty: stock,
      type: "Entrada",
      date: new Date().toLocaleString("pt-BR"),
      reason: "Cadastro de novo item",
      operator: operatorName
    });

    showToast("Produto cadastrado com sucesso!", "success");
  }

  MercadinhoDB.save(db);
  document.getElementById("modal-product").classList.remove("active");
  renderProductsTable();
  checkStockAlerts();
}

window.editProduct = function (id) {
  const db = MercadinhoDB.data;
  const item = db.products.find((p) => p.id === id);
  if (!item) return;

  document.getElementById("prod-id").value = item.id;
  document.getElementById("prod-name").value = item.name;
  document.getElementById("prod-sku").value = item.sku;
  document.getElementById("prod-category").value = item.category;
  document.getElementById("prod-price").value = item.price;
  document.getElementById("prod-stock").value = item.stock;
  document.getElementById("prod-image").value = item.image;

  document.getElementById("modal-product-title").textContent = "Editar Produto";
  document.getElementById("modal-product").classList.add("active");
};

window.deleteProduct = function (id) {
  const db = MercadinhoDB.data;
  const item = db.products.find((p) => p.id === id);
  if (!item) return;

  if (confirm(`Tem certeza que deseja excluir permanentemente o produto "${item.name}"?`)) {
    if (item.stock > 0) {
      db.inventory_logs.unshift({
        id: db.inventory_logs.length + 1,
        sku: item.sku,
        name: item.name,
        qty: -item.stock,
        type: "Saída",
        date: new Date().toLocaleString("pt-BR"),
        reason: "Exclusão do produto do cadastro",
        operator: localStorage.getItem("mercadinho_username") || "Admin"
      });
    }

    db.products = db.products.filter((p) => p.id !== id);
    MercadinhoDB.save(db);

    showToast("Produto excluído com sucesso.", "info");
    renderProductsTable();
    checkStockAlerts();
  }
};

window.initProductsPage = initProductsPage;
