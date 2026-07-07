document.addEventListener('DOMContentLoaded', () => {

    // 🔴 IMPORTANTE: Deixe esta linha descomentada na PRIMEIRA VEZ que atualizar a página. 
    // Isso vai forçar o navegador a esquecer os emojis e carregar as imagens novas.
    // DEPOIS QUE AS IMAGENS APARECEREM, APAGUE ESTA LINHA PARA NÃO RESETAR O ESTOQUE SEMPRE!
    localStorage.removeItem('mercadinho_produtos'); 

    // 1. Mock de Dados Inicial (Agora apenas com caminhos de imagens reais)
    const defaultProdutos = [
        { id: 1, nome: "Pão Italiano Artesanal", preco: 14.90, img: "assets/pão.jpg", estoque: 12, categoria: "Padaria" },
        { id: 2, nome: "Café Gourmet 500g", preco: 24.50, img: "assets/café.jpg", estoque: 45, categoria: "Bebidas" },
        { id: 3, nome: "Leite Integral 1L", preco: 5.40, img: "assets/leite.jpg", estoque: 120, categoria: "Bebidas" },
        { id: 4, nome: "Azeite Extra Virgem", preco: 38.90, img: "assets/azeite.jpg", estoque: 15, categoria: "Outros" },
        { id: 5, nome: "Maçã Fuji (KG)", preco: 9.80, img: "assets/maçã.jpg", estoque: 30, categoria: "Hortifrúti" },
        { id: 6, nome: "Ovos Brancos (Dz)", preco: 11.20, img: "assets/ovos.jpg", estoque: 22, categoria: "Outros" },
        { id: 7, nome: "Refrigerante", preco: 8.50, img: "assets/coca-cola.jpg", estoque: 50, categoria: "Bebidas" },
        { id: 8, nome: "Queijo Mussarela (KG)", preco: 45.00, img: "assets/queijo.jpg", estoque: 8, categoria: "Outros" }
    ];

    // Carrega ou inicializa no localStorage
    if (!localStorage.getItem('mercadinho_produtos')) {
        localStorage.setItem('mercadinho_produtos', JSON.stringify(defaultProdutos));
    }

    let produtos = JSON.parse(localStorage.getItem('mercadinho_produtos'));
    let carrinho = [];
    let categoriaAtiva = "Todos";
    let buscaTermo = "";

    // Canal de comunicação em tempo real com o Dashboard
    const posChannel = new BroadcastChannel('mercadinho_sync');

    const productsGrid = document.getElementById('productsGrid');
    const cartItemsDiv = document.getElementById('cartItems');
    const subtotalEl = document.getElementById('subtotalValue');
    const totalEl = document.getElementById('totalValue');
    const btnCheckout = document.getElementById('btnCheckout');
    const searchInput = document.getElementById('searchProduct');

    // Generates transaction code
    function gerarIdTrx() {
        return "TRX-" + Math.floor(1000 + Math.random() * 9000);
    }

    // 2. Renderizar Produtos na Vitrine com Filtros
    function renderizarProdutos() {
        productsGrid.innerHTML = '';
        
        // Filtra produtos
        const produtosFiltrados = produtos.filter(prod => {
            const matchesCategoria = (categoriaAtiva === "Todos" || prod.categoria === categoriaAtiva);
            const matchesBusca = prod.nome.toLowerCase().includes(buscaTermo.toLowerCase());
            return matchesCategoria && matchesBusca;
        });

        if (produtosFiltrados.length === 0) {
            productsGrid.innerHTML = '<div class="empty-cart-msg" style="grid-column: 1/-1; margin-top: 30px;">Nenhum produto encontrado.</div>';
            return;
        }

        produtosFiltrados.forEach(prod => {
            const card = document.createElement('div');
            card.className = `product-card ${prod.estoque === 0 ? 'out-of-stock' : ''}`;
            
            // Aqui substituímos a div antiga por uma tag <img> real
            card.innerHTML = `
                <div class="stock-badge">${prod.estoque} un</div>
                <div class="product-img">
                    <img src="${prod.img}" alt="${prod.nome}" style="max-width: 100%; height: auto; border-radius: 8px;">
                </div>
                <div class="product-name">${prod.nome}</div>
                <div class="product-price">R$ ${prod.preco.toFixed(2).replace('.', ',')}</div>
            `;
            
            // Clicou no produto = Vai pro carrinho se tiver estoque
            card.addEventListener('click', () => {
                if (prod.estoque > 0) {
                    adicionarAoCarrinho(prod);
                } else {
                    alert('Produto temporariamente esgotado!');
                }
            });
            productsGrid.appendChild(card);
        });
    }

    // 3. Lógica do Carrinho
    function adicionarAoCarrinho(produto) {
        const itemExistente = carrinho.find(item => item.id === produto.id);
        const estoqueDisponivel = produto.estoque;
        
        if (itemExistente) {
            if (itemExistente.qtd < estoqueDisponivel) {
                itemExistente.qtd++;
            } else {
                alert(`Estoque máximo atingido para ${produto.nome}!`);
                return;
            }
        } else {
            carrinho.push({ ...produto, qtd: 1 });
        }
        
        atualizarCarrinho();
    }

    function alterarQuantidade(id, delta) {
        const item = carrinho.find(item => item.id === id);
        const prod = produtos.find(p => p.id === id);

        if (item && prod) {
            if (delta > 0 && item.qtd >= prod.estoque) {
                alert(`Estoque máximo atingido para ${prod.nome}!`);
                return;
            }
            item.qtd += delta;
            if (item.qtd <= 0) {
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

    // 4. Finalização de Compra
    function finalizarVenda() {
        if (carrinho.length === 0) return;

        // Verifica se o caixa está aberto antes de prosseguir
        const caixaObj = JSON.parse(localStorage.getItem('mercadinho_caixa')) || { aberto: false, saldo: 0 };
        if (!caixaObj.aberto) {
            alert('⚠️ O caixa está FECHADO! Por favor, abra o caixa no Dashboard para poder realizar vendas.');
            window.location.href = 'dashboard.html';
            return;
        }
        
        btnCheckout.textContent = 'Processando...';
        btnCheckout.disabled = true;
        
        setTimeout(() => {
            const total = carrinho.reduce((sum, item) => sum + (item.preco * item.qtd), 0);
            const totalItens = carrinho.reduce((sum, item) => sum + item.qtd, 0);
            
            // Pega método de pagamento ativo
            const activePayBtn = document.querySelector('.pay-btn.active');
            const formaPagamento = activePayBtn ? activePayBtn.innerText.trim() : 'Dinheiro';

            // Cria transação
            const vendas = JSON.parse(localStorage.getItem('mercadinho_vendas') || '[]');
            const novaVenda = {
                id: gerarIdTrx(),
                data: new Date().toISOString(),
                total: total,
                itensQtd: totalItens,
                pagamento: formaPagamento,
                itens: carrinho.map(i => ({ nome: i.nome, qtd: i.qtd, preco: i.preco }))
            };
            vendas.push(novaVenda);
            localStorage.setItem('mercadinho_vendas', JSON.stringify(vendas));

            // Atualiza estoque no localStorage e na memória
            carrinho.forEach(item => {
                const prodIndex = produtos.findIndex(p => p.id === item.id);
                if (prodIndex !== -1) {
                    produtos[prodIndex].estoque = Math.max(0, produtos[prodIndex].estoque - item.qtd);
                }
            });
            localStorage.setItem('mercadinho_produtos', JSON.stringify(produtos));

            // Atualiza saldo do caixa aberto
            caixaObj.saldo = parseFloat((caixaObj.saldo + total).toFixed(2));
            localStorage.setItem('mercadinho_caixa', JSON.stringify(caixaObj));

            alert('✅ Venda finalizada com sucesso! Recibo impresso.');

            // Notifica o Dashboard em tempo real via BroadcastChannel
            posChannel.postMessage({ tipo: 'nova_venda', venda: novaVenda });
            
            // Limpa carrinho
            carrinho = [];
            atualizarCarrinho();
            renderizarProdutos(); // Atualiza estoque visual na tela

            btnCheckout.disabled = false;
            btnCheckout.innerHTML = `Finalizar Venda (Espaço) <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>`;
            
            if (searchInput) {
                searchInput.value = '';
                buscaTermo = '';
                searchInput.focus();
            }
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

    // Filtros de Categoria (Pills)
    const catPills = document.querySelectorAll('.cat-pill');
    catPills.forEach(pill => {
        pill.addEventListener('click', () => {
            catPills.forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            categoriaAtiva = pill.textContent.trim();
            renderizarProdutos();
        });
    });

    // Filtro de Busca por Input
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            buscaTermo = e.target.value;
            renderizarProdutos();
        });
    }

    // Atalhos Globais de Teclado
    document.addEventListener('keydown', (e) => {
        // ESPAÇO para finalizar venda (somente se não estiver digitando na busca)
        if (e.code === 'Space' && document.activeElement !== searchInput) {
            e.preventDefault();
            if (!btnCheckout.disabled && carrinho.length > 0) finalizarVenda();
        }
        
        // ESC para limpar carrinho
        if (e.code === 'Escape') {
            carrinho = [];
            atualizarCarrinho();
            if (searchInput) {
                searchInput.value = '';
                buscaTermo = '';
                searchInput.focus();
            }
            renderizarProdutos();
        }
    });

    // Inicialização
    renderizarProdutos();
    if (searchInput) searchInput.focus();
});