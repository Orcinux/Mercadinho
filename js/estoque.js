document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'mercadinho_produtos';
    
    // 🔴 IMPORTANTE: Deixe esta linha descomentada na PRIMEIRA VEZ que atualizar a página de estoque.
    // Isso vai forçar o navegador a atualizar o banco do localStorage com as imagens novas.
    // DEPOIS QUE AS IMAGENS APARECEREM NA TABELA, APAGUE OU COMENTE ESTA LINHA!
    // localStorage.removeItem(STORAGE_KEY);

    // Captura de Elementos DOM
    const tableBody = document.getElementById('productsTableBody');
    const searchInput = document.getElementById('productSearch');
    const statTotalItems = document.getElementById('statTotalItems');
    const statLowStock = document.getElementById('statLowStock');
    const statStockValue = document.getElementById('statStockValue');
    const lowStockCard = document.getElementById('lowStockCard');
    
    // Elementos do Formulário e Modal
    const modal = document.getElementById('productModal');
    const modalTitle = document.getElementById('modalTitle');
    const productForm = document.getElementById('productForm');
    const prodImgInput = document.getElementById('prodImg'); // Atualizado para o input do tipo arquivo
    const btnOpenModal = document.getElementById('btnOpenProductModal');
    const btnCloseModal = document.getElementById('btnCloseProductModal');
    const btnCancelModal = document.getElementById('btnCancelProductModal');
    const btnResetProducts = document.getElementById('btnResetProducts');

    // 1. Dados Iniciais de Fábrica (Mock) sincronizados com os dados base do POS
    const produtosIniciais = [
        { id: 1, nome: "Pão Italiano Artesanal", preco: 14.90, precoCusto: 8.20, img: "assets/pão.jpg", estoque: 12, categoria: "Padaria" },
        { id: 2, nome: "Café Gourmet 500g", preco: 24.50, precoCusto: 15.00, img: "assets/café.jpg", estoque: 45, categoria: "Mercearia" },
        { id: 3, nome: "Leite Integral 1L", preco: 5.40, precoCusto: 3.10, img: "assets/leite.jpg", estoque: 120, categoria: "Mercearia" },
        { id: 4, nome: "Azeite Extra Virgem", preco: 38.90, precoCusto: 22.40, img: "assets/azeite.jpg", estoque: 15, categoria: "Mercearia" },
        { id: 5, nome: "Maçã Fuji (KG)", preco: 9.80, precoCusto: 4.50, img: "assets/maçã.jpg", estoque: 30, categoria: "Hortifrúti" },
        { id: 6, nome: "Ovos Brancos (Dz)", preco: 11.20, precoCusto: 6.80, img: "assets/ovos.jpg", estoque: 14, categoria: "Hortifrúti" },
        { id: 7, nome: "Refrigerante Cola 2L", preco: 8.50, precoCusto: 4.20, img: "assets/coca-cola.jpg", estoque: 50, categoria: "Bebidas" },
        { id: 8, nome: "Queijo Mussarela (KG)", preco: 45.00, precoCusto: 28.00, img: "assets/queijo.jpg", estoque: 8, categoria: "Mercearia" }
    ];

    // Ler lista atualizada
    function obterProdutos() {
        const dados = localStorage.getItem(STORAGE_KEY);
        if (!dados) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(produtosIniciais));
            return produtosIniciais;
        }
        return JSON.parse(dados);
    }

    // Guardar lista atualizada
    function salvarProdutosNaStorage(novaLista) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(novaLista));
    }

    // 2. Renderização da Tabela e Cálculo de Métricas
    function renderizarTabela(filtro = '') {
        const lista = obterProdutos();
        tableBody.innerHTML = '';
        
        let totalItens = lista.length;
        let baixoStockContador = 0;
        let valorTotalEstoque = 0;

        const listaFiltrada = lista.filter(p => 
            p.nome.toLowerCase().includes(filtro.toLowerCase()) ||
            p.categoria.toLowerCase().includes(filtro.toLowerCase())
        );

        listaFiltrada.forEach(prod => {
            // Processamento dos Indicadores Matemáticos
            valorTotalEstoque += (prod.preco * prod.estoque);
            const IsBaixoStock = prod.estoque < 15;
            if (IsBaixoStock) baixoStockContador++;

            // Construção Visual da Linha
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div class="product-cell">
                        <div class="product-avatar" style="overflow: hidden; display: flex; align-items: center; justify-content: center;">
                            <img src="${prod.img}" alt="${prod.nome}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 4px;">
                        </div>
                        <div class="product-title">${prod.nome}</div>
                    </div>
                </td>
                <td><span class="badge-category">${prod.categoria}</span></td>
                <td class="text-right">R$ ${prod.precoCusto.toFixed(2).replace('.', ',')}</td>
                <td class="text-right" style="color:var(--primary-green); font-weight:600;">R$ ${prod.preco.toFixed(2).replace('.', ',')}</td>
                <td class="text-center">
                    <span class="stock-indicator ${IsBaixoStock ? 'critical' : 'normal'}">
                        ${prod.estoque} un
                    </span>
                </td>
                <td class="text-center">
                    <div class="action-box">
                        <button class="btn-action edit" data-id="${prod.id}">Editar</button>
                        <button class="btn-action delete" data-id="${prod.id}">Eliminar</button>
                    </div>
                </td>
            `;
            tableBody.appendChild(tr);
        });

        // Caso a pesquisa falhe em achar resultados
        if(listaFiltrada.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center; color:var(--text-light); padding:40px;">Nenhum produto em catálogo corresponde à pesquisa.</td></tr>`;
        }

        // Atualizar painéis estáticos superiores
        statTotalItems.textContent = totalItens;
        statLowStock.textContent = baixoStockContador;
        statStockValue.textContent = `R$ ${valorTotalEstoque.toFixed(2).replace('.', ',')}`;

        // Alerta visual no painel superior caso haja roturas iminentes
        if(baixoStockContador > 0) {
            lowStockCard.style.borderColor = '#fca5a5';
            lowStockCard.style.backgroundColor = '#fff5f5';
        } else {
            lowStockCard.style.borderColor = 'var(--border-color)';
            lowStockCard.style.backgroundColor = '#ffffff';
        }

        // Atrelar eventos dinâmicos aos botões gerados
        adicionarEventosBotoes();
    }

    // 3. Controladores das Ações de Linha (Editar e Eliminar)
    function adicionarEventosBotoes() {
        document.querySelectorAll('.btn-action.edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idProd = parseInt(e.target.dataset.id) || e.target.dataset.id;
                abrirModalParaEdicao(idProd);
            });
        });

        document.querySelectorAll('.btn-action.delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idProd = parseInt(e.target.dataset.id) || e.target.dataset.id;
                if(confirm('Tem a certeza que deseja remover este produto do catálogo do Mercadinho?')) {
                    let lista = obterProdutos();
                    lista = lista.filter(p => p.id !== idProd);
                    salvarProdutosNaStorage(lista);
                    renderizarTabela(searchInput.value);
                }
            });
        });
    }

    // 4. Fluxo e Submissão do Formulário do Modal
    function gerirModal(abrir) {
        modal.style.display = abrir ? 'flex' : 'none';
        if (!abrir) {
            productForm.reset();
            document.getElementById('productId').value = '';
        } else {
            document.getElementById('prodNome').focus();
        }
    }

    function abrirModalParaEdicao(id) {
        const lista = obterProdutos();
        const prod = lista.find(p => p.id === id);
        
        if (prod) {
            modalTitle.textContent = "Editar Dados do Produto";
            document.getElementById('productId').value = prod.id;
            document.getElementById('prodNome').value = prod.nome;
            document.getElementById('prodCat').value = prod.categoria;
            document.getElementById('prodCusto').value = prod.precoCusto;
            document.getElementById('prodPreco').value = prod.preco;
            document.getElementById('prodEstoque').value = prod.estoque;
            
            // Nota: Inputs de arquivo por segurança não podem ter seu value definido via JS.
            // A imagem antiga continua salva de forma transparente no objeto através da lógica do salvarProduto.
            
            gerirModal(true);
        }
    }

    btnOpenModal.addEventListener('click', () => {
        modalTitle.textContent = "Cadastrar Novo Produto";
        gerirModal(true);
    });
    btnCloseModal.addEventListener('click', () => gerirModal(false));
    btnCancelModal.addEventListener('click', () => gerirModal(false));

    // NOVA LÓGICA DE CAPTURA DO FORMULÁRIO (ASSÍNCRONA COM FILEREADER)
    productForm.addEventListener('submit', function(e) {
        e.preventDefault();

        // Captura o arquivo de imagem selecionado
        const imagemArquivo = prodImgInput.files[0];

        if (imagemArquivo) {
            const reader = new FileReader();
            
            // Executado quando o navegador termina de ler o arquivo de imagem
            reader.onload = function(event) {
                const imagemBase64 = event.target.result;
                salvarProduto(imagemBase64);
            };

            // Transforma a imagem em texto Base64
            reader.readAsDataURL(imagemArquivo);
        } else {
            // Se o usuário não enviou imagem, passa null
            salvarProduto(null); 
        }
    });

    function salvarProduto(imagemUrl) {
        const idExistente = document.getElementById('productId').value;
        let lista = obterProdutos();

        const nome = document.getElementById('prodNome').value;
        const categoria = document.getElementById('prodCat').value;
        const custo = document.getElementById('prodCusto').value;
        const preco = document.getElementById('prodPreco').value;
        const estoque = document.getElementById('prodEstoque').value;

        // Resolução do problema da imagem na Edição vs Criação
        let imagemFinal = 'https://placehold.co/40x40?text=📦'; // Imagem padrão para novos itens
        
        if (idExistente) {
            // Se for edição, localiza o produto antigo para herdar a foto caso nenhuma nova tenha sido enviada
            const idFormatado = parseInt(idExistente) || idExistente;
            const produtoAntigo = lista.find(p => p.id === idFormatado);
            if (produtoAntigo) {
                imagemFinal = imagemUrl || produtoAntigo.img;
            }
        } else {
            // Se for um novo produto, usa a imagem convertida ou a padrão
            imagemFinal = imagemUrl || 'https://placehold.co/40x40?text=📦';
        }

        const dadosProduto = {
            id: idExistente ? (parseInt(idExistente) || idExistente) : Date.now().toString(),
            nome: nome,
            categoria: categoria,
            precoCusto: parseFloat(custo),
            preco: parseFloat(preco),
            estoque: parseInt(estoque),
            img: imagemFinal
        };

        if (idExistente) {
            // Modo Edição: substitui o item correspondente
            lista = lista.map(p => p.id === dadosProduto.id ? dadosProduto : p);
        } else {
            // Modo Criação: adiciona no topo da lista
            lista.unshift(dadosProduto);
        }

        salvarProdutosNaStorage(lista);
        gerirModal(false); // Fecha o modal e limpa o formulário
        renderizarTabela(searchInput.value);
    }

    // Filtro em tempo real por digitação
    searchInput.addEventListener('input', (e) => renderizarTabela(e.target.value));

    // Repor a base de dados padrão de teste
    btnResetProducts.addEventListener('click', () => {
        if(confirm('Atenção: Isto irá repor os produtos iniciais de simulação. Continuar?')) {
            localStorage.removeItem(STORAGE_KEY);
            renderizarTabela();
        }
    });

    // Inicialização do módulo ao carregar o ecrã
    renderizarTabela();
});