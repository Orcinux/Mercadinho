document.addEventListener('DOMContentLoaded', () => {
    const STORAGE_KEY = 'mercadinho_transacoes';
    
    // Elementos da Interface
    const tableBody = document.getElementById('financialTableBody');
    const totalReceitasEl = document.getElementById('totalReceitas');
    const totalDespesasEl = document.getElementById('totalDespesas');
    const saldoLiquidoEl = document.getElementById('saldoLiquido');
    const balanceCard = document.getElementById('balanceCard');
    const searchInput = document.getElementById('tableSearch');
    
    // Elementos do Modal
    const modal = document.getElementById('expenseModal');
    const btnOpenModal = document.getElementById('btnOpenModal');
    const btnCloseModal = document.getElementById('btnCloseModal');
    const btnCancelModal = document.getElementById('btnCancelModal');
    const expenseForm = document.getElementById('expenseForm');
    const btnClearStorage = document.getElementById('btnClearStorage');

    // 1. Base de dados Mock Inicial (Caso o localStorage esteja vazio)
    const dadosIniciais = [
        { id: 101, data: "2026-07-07", tipo: "entrada", descricao: "Venda Caixa #TRX-8102", categoria: "Vendas", valor: 350.50 },
        { id: 102, data: "2026-07-07", tipo: "saida", descricao: "Fatura de Energia Elétrica", categoria: "Infraestrutura", valor: 420.00 },
        { id: 103, data: "2026-07-06", tipo: "entrada", descricao: "Venda Caixa #TRX-8099", categoria: "Vendas", valor: 1250.00 },
        { id: 104, data: "2026-07-05", tipo: "saida", descricao: "Reposição Hortifrúti Sítio Verde", categoria: "Fornecedores", valor: 680.00 }
    ];

    // Obter dados do LocalStorage
    function obterTransacoes() {
        const dados = localStorage.getItem(STORAGE_KEY);
        if (!dados) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(dadosIniciais));
            return dadosIniciais;
        }
        return JSON.parse(dados);
    }

    // 2. Processar Matemática e Atualizar Ecrã
    function renderizarFinanceiro(filtro = '') {
        const transacoes = obterTransacoes();
        tableBody.innerHTML = '';
        
        let receitas = 0;
        let despesas = 0;

        // Filtrar transações se houver busca ativa
        const transacoesFiltradas = transacoes.filter(t => 
            t.descricao.toLowerCase().includes(filtro.toLowerCase()) ||
            t.categoria.toLowerCase().includes(filtro.toLowerCase())
        );

        transacoesFiltradas.forEach(t => {
            // Soma global (independente do filtro de pesquisa visual)
            if (t.tipo === 'entrada') receitas += t.valor;
            if (t.tipo === 'saida') despesas += t.valor;

            // Injetar linha estruturada na tabela
            const tr = document.createElement('tr');
            const dataFormatada = new Date(t.data + 'T00:00:00').toLocaleDateString('pt-PT');
            const valorFormatado = `R$ ${t.valor.toFixed(2).replace('.', ',')}`;

            tr.innerHTML = `
                <td>${dataFormatada}</td>
                <td><strong>${t.descricao}</strong></td>
                <td><span style="color: var(--text-muted); font-size:13px;">${t.categoria}</span></td>
                <td><span class="badge-type ${t.tipo}">${t.tipo.toUpperCase()}</span></td>
                <td class="text-right ${t.tipo === 'entrada' ? 'val-entrada' : 'val-saida'}">
                    ${t.tipo === 'entrada' ? '+' : '-'} ${valorFormatado}
                </td>
            `;
            tableBody.appendChild(tr);
        });

        // Caso a busca retorne vazia
        if (transacoesFiltradas.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center; color:var(--text-light); padding:40px;">Nenhuma transação encontrada.</td></tr>`;
        }

        // Atualizar Painéis Numéricos
        const saldo = receitas - despesas;
        totalReceitasEl.textContent = `R$ ${receitas.toFixed(2).replace('.', ',')}`;
        totalDespesasEl.textContent = `R$ ${despesas.toFixed(2).replace('.', ',')}`;
        saldoLiquidoEl.textContent = `R$ ${saldo.toFixed(2).replace('.', ',')}`;

        // Feedback visual do Card de Saldo
        if (saldo < 0) {
            balanceCard.style.backgroundColor = '#fff5f5';
            balanceCard.style.borderColor = '#feb2b2';
            saldoLiquidoEl.style.color = '#dc2626';
        } else {
            balanceCard.style.backgroundColor = '#ffffff';
            balanceCard.style.borderColor = 'var(--border-color)';
            saldoLiquidoEl.style.color = 'var(--text-main)';
        }
    }

    // 3. Gestão das Ações do Modal
    function toggleModal(open) {
        modal.style.display = open ? 'flex' : 'none';
        if (open) document.getElementById('desc').focus();
    }

    btnOpenModal.addEventListener('click', () => toggleModal(true));
    btnCloseModal.addEventListener('click', () => toggleModal(false));
    btnCancelModal.addEventListener('click', () => toggleModal(false));

    // Gravar nova despesa via formulário
    expenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const novaDespesa = {
            id: Date.now(),
            data: new Date().toISOString().split('T')[0], // Data de hoje no formato YYYY-MM-DD
            tipo: 'saida',
            descricao: document.getElementById('desc').value,
            categoria: document.getElementById('cat').value,
            valor: parseFloat(document.getElementById('val').value)
        };

        const listaAtual = obterTransacoes();
        listaAtual.unshift(novaDespesa); // Adiciona no início da lista
        localStorage.setItem(STORAGE_KEY, JSON.stringify(listaAtual));
        
        expenseForm.reset();
        toggleModal(false);
        renderizarFinanceiro();
    });

    // 4. Input de Pesquisa Dinâmico
    searchInput.addEventListener('input', (e) => {
        renderizarFinanceiro(e.target.value);
    });

    // Limpar histórico (útil para testes de desenvolvimento)
    btnClearStorage.addEventListener('click', () => {
        if(confirm('Deseja repor os dados financeiros originais?')) {
            localStorage.removeItem(STORAGE_KEY);
            renderizarFinanceiro();
        }
    });

    // Inicializar o ecrã ao carregar a página
    renderizarFinanceiro();
});