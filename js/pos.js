document.addEventListener('DOMContentLoaded', () => {
    // 1. Mock de Dados (Produtos do Mercadinho)
    const produtos = [
        { id: 1, nome: "Pão Italiano Artesanal", preco: 14.90, img: "🥖", estoque: 12 },
        { id: 2, nome: "Café Gourmet 500g", preco: 24.50, img: "☕", estoque: 45 },
        { id: 3, nome: "Leite Integral 1L", preco: 5.40, img: "🥛", estoque: 120 },
        { id: 4, nome: "Azeite Extra Virgem", preco: 38.90, img: "🍾", estoque: 15 },
        { id: 5, nome: "Maçã Fuji (KG)", preco: 9.80, img: "🍎", estoque: 30 },
        { id: 6, nome: "Ovos Brancos (Dz)", preco: 11.20, img: "🥚", estoque: 22 },
        { id: 7, nome: "Refrigerante Cola 2L", preco: 8.50, img: "🥤", estoque: 50 },
        { id: 8, nome: "Queijo Mussarela (KG)", preco: 45.00, img: "🧀", estoque: 8 }
    ];

    let carrinho = [];
    const productsGrid = document.getElementById('productsGrid');
    const cartItemsDiv = document.getElementById('cartItems');
    const subtotalEl = document.getElementById('subtotalValue');
    const totalEl = document.getElementById('totalValue');
    const btnCheckout = document.getElementById('btnCheckout');

    // 2. Renderizar Produtos na Vitrine
    function renderizarProdutos() {
        productsGrid.innerHTML = '';
        produtos.forEach(prod => {
            const card = document.createElement('div');
            card.className = 'product-card';
            card.innerHTML = `
                <div class="stock-badge">${prod.estoque} un</div>
                <div class="product-img">${prod.img}</div>
                <div class="product-name">${prod.nome}</div>
                <div class="product-price">R$ ${prod.preco.toFixed(2).replace('.', ',')}</div>
            `;
            // Clicou no produto = Vai pro carrinho
            card.addEventListener('click', () => adicionarAoCarrinho(prod));
            productsGrid.appendChild(card);
        });
    }

    // 3. Lógica do Carrinho
    function adicionarAoCarrinho(produto) {
        const itemExistente = carrinho.find(item => item.id === produto.id);
        
        if (itemExistente) {
            itemExistente.qtd++;
        } else {
            carrinho.push({ ...produto, qtd: 1 });
        }
        
        atualizarCarrinho();
    }

    function alterarQuantidade(id, delta) {
        const item = carrinho.find(item => item.id === id);
        if (item) {
            item.qtd += delta;
            if (item.qtd <= 0) {
                // Remove o item se a quantidade chegar a zero
                carrinho = carrinho.filter(i => i.id !== id);
            }
            atualizarCarrinho();
        }
    }

    function atualizarCarrinho() {
        cartItemsDiv.innerHTML = '';
        let total = 0;

        if (carrinho.length === 0) {
            cartItemsDiv.innerHTML = '<div class="empty-cart-msg">Carrinho vazio.<br>Adicione itens para iniciar.</div>';
            btnCheckout.disabled = true;
        } else {
            btnCheckout.disabled = false;
            
            carrinho.forEach(item => {
                const subtotalItem = item.preco * item.qtd;
                total += subtotalItem;

                const row = document.createElement('div');
                row.className = 'cart-item';
                row.innerHTML = `
                    <div class="item-info">
                        <h4>${item.nome}</h4>
                        <span class="item-price">R$ ${(item.preco).toFixed(2).replace('.', ',')}</span>
                    </div>
                    <div class="qty-controls">
                        <button class="qty-btn minus" data-id="${item.id}">-</button>
                        <span class="qty-value">${item.qtd}</span>
                        <button class="qty-btn plus" data-id="${item.id}">+</button>
                    </div>
                `;
                cartItemsDiv.appendChild(row);
            });

            // Atrelar eventos aos botões de + e -
            document.querySelectorAll('.qty-btn.minus').forEach(btn => {
                btn.addEventListener('click', (e) => alterarQuantidade(parseInt(e.target.dataset.id), -1));
            });
            document.querySelectorAll('.qty-btn.plus').forEach(btn => {
                btn.addEventListener('click', (e) => alterarQuantidade(parseInt(e.target.dataset.id), 1));
            });
        }

        // Atualiza os valores finais
        const valorFormatado = `R$ ${total.toFixed(2).replace('.', ',')}`;
        subtotalEl.textContent = valorFormatado;
        totalEl.textContent = valorFormatado;
    }

    // 4. Finalização de Compra e Atalhos de Teclado
    function finalizarVenda() {
        if (carrinho.length === 0) return;
        
        btnCheckout.textContent = 'Processando...';
        
        // Simula o tempo de processamento de máquina de cartão/NF
        setTimeout(() => {
            alert('✅ Venda finalizada com sucesso! Recibo impresso.');
            carrinho = []; // Limpa o carrinho
            atualizarCarrinho();
            btnCheckout.innerHTML = `Finalizar Venda (Espaço) <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>`;
            document.getElementById('searchProduct').focus();
        }, 800);
    }

    btnCheckout.addEventListener('click', finalizarVenda);

    // Seleção de forma de pagamento
    const payBtns = document.querySelectorAll('.pay-btn');
    payBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            payBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // Atalhos Globais de Teclado
    document.addEventListener('keydown', (e) => {
        // ESPAÇO para finalizar venda (somente se não estiver digitando na busca)
        if (e.code === 'Space' && document.activeElement.id !== 'searchProduct') {
            e.preventDefault();
            if(!btnCheckout.disabled) finalizarVenda();
        }
        
        // ESC para limpar carrinho
        if (e.code === 'Escape') {
            carrinho = [];
            atualizarCarrinho();
            document.getElementById('searchProduct').value = '';
            document.getElementById('searchProduct').focus();
        }
    });

    // Inicialização
    renderizarProdutos();
    document.getElementById('searchProduct').focus();
});