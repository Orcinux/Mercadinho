document.addEventListener('DOMContentLoaded', () => {
    // -------------------------------------------------------------------------
    // 1. MOCK DATA SEEDING (Banco de Dados Simulado)
    // -------------------------------------------------------------------------
    const defaultProdutos = [
        { id: 1, nome: "Pão Italiano Artesanal", preco: 14.90, img: "🥖", estoque: 12, categoria: "Padaria" },
        { id: 2, nome: "Café Gourmet 500g", preco: 24.50, img: "☕", estoque: 45, categoria: "Bebidas" },
        { id: 3, nome: "Leite Integral 1L", preco: 5.40, img: "🥛", estoque: 120, categoria: "Bebidas" },
        { id: 4, nome: "Azeite Extra Virgem", preco: 38.90, img: "🍾", estoque: 15, categoria: "Outros" },
        { id: 5, nome: "Maçã Fuji (KG)", preco: 9.80, img: "🍎", estoque: 30, categoria: "Hortifrúti" },
        { id: 6, nome: "Ovos Brancos (Dz)", preco: 11.20, img: "🥚", estoque: 22, categoria: "Outros" },
        { id: 7, nome: "Refrigerante Cola 2L", preco: 8.50, img: "🥤", estoque: 50, categoria: "Bebidas" },
        { id: 8, nome: "Queijo Mussarela (KG)", preco: 45.00, img: "🧀", estoque: 8, categoria: "Outros" }
    ];

    function seedDatabase() {
        if (!localStorage.getItem('mercadinho_produtos')) {
            localStorage.setItem('mercadinho_produtos', JSON.stringify(defaultProdutos));
        }

        if (!localStorage.getItem('mercadinho_vendas')) {
            const vendas = [];
            const agora = new Date();
            const pagamentos = ["Cartão", "PIX", "Dinheiro"];
            const produtos = JSON.parse(localStorage.getItem('mercadinho_produtos')) || defaultProdutos;

            // Gera dados realistas dos últimos 7 dias (incluindo hoje)
            for (let i = 6; i >= 0; i--) {
                const diaData = new Date(agora.getTime() - i * 24 * 60 * 60 * 1000);
                
                // Hoje gera 2-3 vendas. Dias anteriores geram 2-5 vendas.
                const numSales = i === 0 ? (Math.floor(Math.random() * 2) + 2) : (Math.floor(Math.random() * 4) + 2);
                
                for (let s = 0; s < numSales; s++) {
                    const horaVenda = new Date(diaData);
                    // Define horários entre 8h e 20h
                    horaVenda.setHours(8 + Math.floor(Math.random() * 12), Math.floor(Math.random() * 60), 0, 0);

                    const numItens = Math.floor(Math.random() * 3) + 1;
                    let totalVenda = 0;
                    let totalItens = 0;
                    const itensVendidos = [];

                    for (let k = 0; k < numItens; k++) {
                        const prod = produtos[Math.floor(Math.random() * produtos.length)];
                        const qtd = Math.floor(Math.random() * 3) + 1;
                        totalVenda += prod.preco * qtd;
                        totalItens += qtd;
                        itensVendidos.push({
                            nome: prod.nome,
                            qtd: qtd,
                            preco: prod.preco
                        });
                    }

                    vendas.push({
                        id: "TRX-" + Math.floor(1000 + Math.random() * 9000),
                        data: horaVenda.toISOString(),
                        total: parseFloat(totalVenda.toFixed(2)),
                        itensQtd: totalItens,
                        pagamento: pagamentos[Math.floor(Math.random() * pagamentos.length)],
                        itens: itensVendidos
                    });
                }
            }
            // Ordena transações das mais recentes para as mais antigas
            vendas.sort((a, b) => new Date(b.data) - new Date(a.data));
            localStorage.setItem('mercadinho_vendas', JSON.stringify(vendas));
        }

        if (!localStorage.getItem('mercadinho_caixa')) {
            localStorage.setItem('mercadinho_caixa', JSON.stringify({ aberto: false, saldo: 0 }));
        }
    }

    // Inicializa banco de dados mock
    seedDatabase();

    // -------------------------------------------------------------------------
    // 2. ELEMENTOS DO DOM & VARIÁVEIS DE ESTADO
    // -------------------------------------------------------------------------
    let vendas = JSON.parse(localStorage.getItem('mercadinho_vendas')) || [];
    let produtos = JSON.parse(localStorage.getItem('mercadinho_produtos')) || [];
    let caixa = JSON.parse(localStorage.getItem('mercadinho_caixa')) || { aberto: false, saldo: 0 };
    
    let activeChartPeriod = "semana"; // "semana" ou "hoje"
    let currentTablePage = 1;
    const tableItemsPerPage = 5;
    let filteredTransactions = [...vendas];

    // Elementos de Métricas
    const elMetricTodaySales = document.getElementById('metricTodaySales');
    const elMetricProfit = document.getElementById('metricEstimatedProfit');
    const elMetricTicket = document.getElementById('metricAverageTicket');
    const elMetricStockAlerts = document.getElementById('metricStockAlerts');
    
    const elTrendTodaySales = document.getElementById('trendTodaySales');
    const elTrendProfit = document.getElementById('trendProfit');
    const elTrendTicket = document.getElementById('trendAverageTicket');
    const elStockCard = document.getElementById('cardStockAlerts');

    // UI Dinâmica
    const elCurrentDateText = document.getElementById('currentDateText');
    const elPeriodSelector = document.getElementById('periodSelector');
    const elBranchSelect = document.getElementById('branchSelect');
    const elGlobalSearch = document.getElementById('globalSearch');
    const elBtnExport = document.getElementById('btnExport');
    
    // Tabela
    const elTableBody = document.getElementById('transactionsTableBody');
    const elTableSearch = document.getElementById('tableSearchInput');
    const elPrevPageBtn = document.getElementById('prevPageBtn');
    const elNextPageBtn = document.getElementById('nextPageBtn');
    const elPaginationInfo = document.getElementById('paginationInfo');

    // Notificações & Caixa
    const elNotificationBtn = document.getElementById('notificationBtn');
    const elNotificationsDropdown = document.getElementById('notificationsDropdown');
    const elNotificationsBadge = document.getElementById('notificationBadge');
    const elNotificationsList = document.getElementById('notificationsList');
    const elClearNotifications = document.getElementById('clearNotifications');
    const elBtnRegisterOpen = document.getElementById('btnRegisterOpen');
    const elRegisterStatusText = document.getElementById('registerStatusText');

    // Toasts
    const elToastContainer = document.getElementById('toastContainer');

    // -------------------------------------------------------------------------
    // 3. TOASTS & NOTIFICAÇÕES (Sistema Visual Premium)
    // -------------------------------------------------------------------------
    function showToast(title, message, type = "success") {
        const toast = document.createElement('div');
        toast.className = 'toast';
        if (type === "warning") {
            toast.style.borderLeftColor = "#ef4444";
        } else if (type === "info") {
            toast.style.borderLeftColor = "#3b82f6";
        }
        
        toast.innerHTML = `
            <div class="toast-header">
                <span class="toast-title">${title}</span>
                <button class="toast-close">&times;</button>
            </div>
            <div class="toast-message">${message}</div>
        `;
        
        elToastContainer.appendChild(toast);

        // Evento para fechar no botão
        toast.querySelector('.toast-close').addEventListener('click', () => {
            closeToast(toast);
        });

        // Autoclose após 3.5s
        setTimeout(() => {
            closeToast(toast);
        }, 3500);
    }

    function closeToast(toast) {
        if (toast.parentElement) {
            toast.classList.add('toast-closing');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }
    }

    // Inicialização de alertas e notificações
    let systemNotifications = [];
    
    function updateNotificationsDropdown() {
        systemNotifications = [];
        
        // Verifica estoque baixo (< 15 unidades)
        const lowStockProducts = produtos.filter(p => p.estoque < 15);
        lowStockProducts.forEach(p => {
            systemNotifications.push({
                id: `stock-${p.id}`,
                title: "Estoque Baixo ⚠️",
                desc: `${p.nome} possui apenas ${p.estoque} unidades no estoque.`,
                time: "Agora"
            });
        });

        // Se o caixa estiver fechado, adiciona um lembrete
        if (!caixa.aberto) {
            systemNotifications.push({
                id: "caixa-fechado",
                title: "Caixa Fechado 🔑",
                desc: "Abra o caixa do dia para registrar novas vendas no PDV.",
                time: "Hoje"
            });
        }

        // Atualiza a badge
        elNotificationsBadge.textContent = systemNotifications.length;
        if (systemNotifications.length === 0) {
            elNotificationsBadge.style.display = "none";
            elNotificationsList.innerHTML = '<div class="empty-dropdown">Nenhuma notificação nova</div>';
        } else {
            elNotificationsBadge.style.display = "flex";
            elNotificationsList.innerHTML = '';
            
            systemNotifications.forEach(n => {
                const item = document.createElement('div');
                item.className = 'notification-item';
                item.innerHTML = `
                    <span class="notif-title">${n.title}</span>
                    <span class="notif-desc">${n.desc}</span>
                    <span class="notif-time">${n.time}</span>
                `;
                elNotificationsList.appendChild(item);
            });
        }
    }

    // Toggle Dropdown
    elNotificationBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        elNotificationsDropdown.classList.toggle('active');
    });

    document.addEventListener('click', () => {
        elNotificationsDropdown.classList.remove('active');
    });

    elNotificationsDropdown.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    elClearNotifications.addEventListener('click', () => {
        showToast("Notificações", "Todas as notificações foram limpas visualmente.", "info");
        elNotificationsBadge.textContent = "0";
        elNotificationsBadge.style.display = "none";
        elNotificationsList.innerHTML = '<div class="empty-dropdown">Nenhuma notificação nova</div>';
    });

    // -------------------------------------------------------------------------
    // 4. DATA ATUAL & INICIALIZAÇÃO DE DATA E HORA
    // -------------------------------------------------------------------------
    function renderCurrentDate() {
        const opcoes = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        const hoje = new Date();
        const dataFormatada = hoje.toLocaleDateString('pt-BR', opcoes);
        // Capitaliza primeira letra
        elCurrentDateText.textContent = dataFormatada.charAt(0).toUpperCase() + dataFormatada.slice(1);
    }
    renderCurrentDate();

    // -------------------------------------------------------------------------
    // 5. CÁLCULO DE MÉTRICAS (Dinâmico do localStorage)
    // -------------------------------------------------------------------------
    function parseLocalDateString(isoStr) {
        return new Date(isoStr);
    }

    function isToday(date) {
        const today = new Date();
        return date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear();
    }

    function isYesterday(date) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        return date.getDate() === yesterday.getDate() &&
            date.getMonth() === yesterday.getMonth() &&
            date.getFullYear() === yesterday.getFullYear();
    }

    function formatCurrency(val) {
        return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
    }

    function calcularMetricas() {
        vendas = JSON.parse(localStorage.getItem('mercadinho_vendas')) || [];
        produtos = JSON.parse(localStorage.getItem('mercadinho_produtos')) || [];

        // Filtra vendas de hoje e de ontem
        const vendasHoje = vendas.filter(v => isToday(parseLocalDateString(v.data)));
        const vendasOntem = vendas.filter(v => isYesterday(parseLocalDateString(v.data)));

        // Soma total
        const totalHoje = vendasHoje.reduce((sum, v) => sum + v.total, 0);
        const totalOntem = vendasOntem.reduce((sum, v) => sum + v.total, 0);

        // Vendas Hoje
        elMetricTodaySales.textContent = formatCurrency(totalHoje);

        // Lucro Estimado (40%)
        const lucroHoje = totalHoje * 0.4;
        const lucroOntem = totalOntem * 0.4;
        elMetricProfit.textContent = formatCurrency(lucroHoje);

        // Ticket Médio
        const ticketHoje = vendasHoje.length > 0 ? (totalHoje / vendasHoje.length) : 0;
        const ticketOntem = vendasOntem.length > 0 ? (totalOntem / vendasOntem.length) : 0;
        elMetricTicket.textContent = formatCurrency(ticketHoje);

        // Alertas de Estoque Baixo (< 15 unidades)
        const estoqueBaixoCount = produtos.filter(p => p.estoque < 15).length;
        elMetricStockAlerts.textContent = `${estoqueBaixoCount} Itens Baixos`;
        
        if (estoqueBaixoCount > 0) {
            elStockCard.classList.add('alert-active');
            document.getElementById('stockAlertsBadge').style.display = 'block';
        } else {
            elStockCard.classList.remove('alert-active');
            document.getElementById('stockAlertsBadge').style.display = 'none';
        }

        // Tendência de Vendas (Hoje vs Ontem)
        atualizarTendencia(elTrendTodaySales, totalHoje, totalOntem);
        atualizarTendencia(elTrendProfit, lucroHoje, lucroOntem);
        atualizarTendencia(elTrendTicket, ticketHoje, ticketOntem);
    }

    function atualizarTendencia(elemento, valorHoje, valorOntem) {
        elemento.className = 'trend';
        if (valorOntem === 0) {
            if (valorHoje > 0) {
                elemento.textContent = "↗ Nova";
                elemento.classList.add('up');
            } else {
                elemento.textContent = "Sem hist.";
                elemento.classList.add('neutral');
            }
            return;
        }

        const pctDiff = ((valorHoje - valorOntem) / valorOntem) * 100;
        
        if (pctDiff > 0) {
            elemento.textContent = `↗ ${pctDiff.toFixed(1)}%`;
            elemento.classList.add('up');
        } else if (pctDiff < 0) {
            elemento.textContent = `↘ ${Math.abs(pctDiff).toFixed(1)}%`;
            elemento.classList.add('down');
        } else {
            elemento.textContent = "Estável";
            elemento.classList.add('neutral');
        }
    }

    // -------------------------------------------------------------------------
    // 6. RENDERIZAÇÃO DO GRÁFICO DE BARRAS DINÂMICO
    // -------------------------------------------------------------------------
    function renderSalesChart(periodo = "semana") {
        const container = document.getElementById('salesBarChart');
        container.innerHTML = '';
        
        const dataAtual = new Date();
        const vendas = JSON.parse(localStorage.getItem('mercadinho_vendas')) || [];

        let chartData = [];

        if (periodo === "semana") {
            const diasSemana = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
            // Monta os últimos 7 dias da semana
            for (let i = 6; i >= 0; i--) {
                const dataDia = new Date(dataAtual.getTime() - i * 24 * 60 * 60 * 1000);
                const diaStr = dataDia.toISOString().split('T')[0];
                const label = diasSemana[dataDia.getDay()];
                
                // Filtra vendas do dia
                const vendasDia = vendas.filter(v => {
                    const dataVenda = parseLocalDateString(v.data).toISOString().split('T')[0];
                    return dataVenda === diaStr;
                });
                
                const totalDia = vendasDia.reduce((sum, v) => sum + v.total, 0);

                chartData.push({
                    label: label + ` (${dataDia.getDate()}/${dataDia.getMonth() + 1})`,
                    value: totalDia,
                    isToday: i === 0
                });
            }
            document.getElementById('chartSubtitle').textContent = "Visualização de vendas diárias nos últimos 7 dias";
        } else {
            // Período de HOJE agrupado por blocos de 2 horas (08h às 20h)
            const blocosHorarios = [
                { label: "08h-10h", start: 8, end: 10 },
                { label: "10h-12h", start: 10, end: 12 },
                { label: "12h-14h", start: 12, end: 14 },
                { label: "14h-16h", start: 14, end: 16 },
                { label: "16h-18h", start: 16, end: 18 },
                { label: "18h-20h", start: 18, end: 20 }
            ];

            const vendasHoje = vendas.filter(v => isToday(parseLocalDateString(v.data)));
            const horaAtual = dataAtual.getHours();

            blocosHorarios.forEach(bloco => {
                const vendasBloco = vendasHoje.filter(v => {
                    const hora = parseLocalDateString(v.data).getHours();
                    return hora >= bloco.start && hora < bloco.end;
                });
                const totalBloco = vendasBloco.reduce((sum, v) => sum + v.total, 0);

                chartData.push({
                    label: bloco.label,
                    value: totalBloco,
                    isToday: horaAtual >= bloco.start && horaAtual < bloco.end
                });
            });
            document.getElementById('chartSubtitle').textContent = "Distribuição de vendas em blocos de horas hoje";
        }

        // Acha o valor máximo do dataset para calcular proporção
        const maxValue = Math.max(...chartData.map(d => d.value), 10); // Evita divisão por zero

        chartData.forEach(d => {
            const bar = document.createElement('div');
            // Altura proporcional (com mínimo de 6% para ser visualizável se houver algum valor)
            const heightPercent = d.value > 0 ? Math.max(6, (d.value / maxValue) * 100) : 1;
            
            bar.className = `bar ${d.isToday ? 'active' : ''}`;
            bar.style.height = `${heightPercent}%`;
            
            // Tooltip e Label
            bar.innerHTML = `
                <span class="bar-tooltip">${formatCurrency(d.value)}</span>
                <span class="bar-label">${d.label.split(' ')[0]}</span>
            `;

            container.appendChild(bar);
        });
    }

    // Toggle do Gráfico
    const btnToggleSemana = document.getElementById('chartToggleSemana');
    const btnToggleHoje = document.getElementById('chartToggleHoje');

    btnToggleSemana.addEventListener('click', () => {
        btnToggleSemana.classList.add('active');
        btnToggleHoje.classList.remove('active');
        activeChartPeriod = "semana";
        renderSalesChart("semana");
    });

    btnToggleHoje.addEventListener('click', () => {
        btnToggleHoje.classList.add('active');
        btnToggleSemana.classList.remove('active');
        activeChartPeriod = "hoje";
        renderSalesChart("hoje");
    });

    // -------------------------------------------------------------------------
    // 7. CATEGORIAS POPULARES (Geração Dinâmica Baseada em Vendas)
    // -------------------------------------------------------------------------
    function renderPopularCategories() {
        const container = document.getElementById('categoriesList');
        container.innerHTML = '';

        const vendas = JSON.parse(localStorage.getItem('mercadinho_vendas')) || [];
        const produtos = JSON.parse(localStorage.getItem('mercadinho_produtos')) || defaultProdutos;

        // Mapeia categorias e acumula receita
        const receitaCategorias = {
            "Padaria": 0,
            "Bebidas": 0,
            "Hortifrúti": 0,
            "Outros": 0
        };

        let receitaTotal = 0;

        vendas.forEach(v => {
            if (v.itens) {
                v.itens.forEach(item => {
                    const prod = produtos.find(p => p.nome === item.nome);
                    const cat = prod ? prod.categoria : "Outros";
                    const valorItem = item.preco * item.qtd;
                    
                    if (receitaCategorias[cat] !== undefined) {
                        receitaCategorias[cat] += valorItem;
                    } else {
                        receitaCategorias["Outros"] += valorItem;
                    }
                    receitaTotal += valorItem;
                });
            }
        });

        // Caso inicial sem receitas de vendas, gera padrão proporcional
        if (receitaTotal === 0) {
            receitaCategorias["Padaria"] = 45;
            receitaCategorias["Bebidas"] = 30;
            receitaCategorias["Hortifrúti"] = 15;
            receitaCategorias["Outros"] = 10;
            receitaTotal = 100;
        }

        // Converte em array e ordena desc
        const sortedCats = Object.entries(receitaCategorias)
            .map(([name, val]) => ({
                name,
                value: val,
                percentage: Math.round((val / receitaTotal) * 100)
            }))
            .sort((a, b) => b.value - a.value);

        const colors = {
            "Padaria": "var(--primary-green)",
            "Bebidas": "#3b82f6",     // Azul moderno
            "Hortifrúti": "#10b981",  // Esmeralda
            "Outros": "#8b5cf6"       // Roxo
        };

        sortedCats.forEach(c => {
            const catItem = document.createElement('div');
            catItem.className = 'cat-item';
            catItem.innerHTML = `
                <div class="cat-info">
                    <span>${c.name}</span>
                    <span>${c.percentage}%</span>
                </div>
                <div class="progress-bar">
                    <div class="progress" style="width: 0%; background-color: ${colors[c.name] || '#94a3b8'};"></div>
                </div>
            `;
            container.appendChild(catItem);

            // Micro-animação ao injetar na tela (slide width)
            setTimeout(() => {
                const progressEl = catItem.querySelector('.progress');
                if (progressEl) {
                    progressEl.style.width = `${c.percentage}%`;
                }
            }, 50);
        });
    }

    // -------------------------------------------------------------------------
    // 8. TABELA DE TRANSAÇÕES (Pesquisa, Paginação e Injeção Dinâmica)
    // -------------------------------------------------------------------------
    function renderTransactionsTable() {
        elTableBody.innerHTML = '';
        
        if (filteredTransactions.length === 0) {
            elTableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 40px; color: var(--text-light);">Nenhuma transação encontrada.</td></tr>';
            elPaginationInfo.textContent = "Mostrando 0 de 0 transações";
            elPrevPageBtn.disabled = true;
            elNextPageBtn.disabled = true;
            return;
        }

        // Paginação
        const totalItems = filteredTransactions.length;
        const totalPages = Math.ceil(totalItems / tableItemsPerPage);
        
        // Corrige página atual se fora do limite
        if (currentTablePage > totalPages) currentTablePage = totalPages;
        if (currentTablePage < 1) currentTablePage = 1;

        const startIndex = (currentTablePage - 1) * tableItemsPerPage;
        const endIndex = Math.min(startIndex + tableItemsPerPage, totalItems);
        
        const pageItems = filteredTransactions.slice(startIndex, endIndex);

        pageItems.forEach(item => {
            const tr = document.createElement('tr');
            const dataVenda = parseLocalDateString(item.data);
            
            // Formata data amigável (Hoje/Ontem ou padrão)
            let dataDisplay = "";
            if (isToday(dataVenda)) {
                dataDisplay = `Hoje, ${dataVenda.toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}`;
            } else if (isYesterday(dataVenda)) {
                dataDisplay = `Ontem, ${dataVenda.toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}`;
            } else {
                dataDisplay = dataVenda.toLocaleDateString('pt-BR') + ' ' + dataVenda.toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'});
            }

            // Define classe do badge do pagamento
            let payClass = "dinheiro";
            const pName = item.pagamento.toLowerCase();
            if (pName.includes('cart') || pName.includes('créd') || pName.includes('déb')) {
                payClass = "cartao";
            } else if (pName.includes('pix')) {
                payClass = "pix";
            }

            tr.innerHTML = `
                <td><span class="trx-id">${item.id}</span></td>
                <td>${dataDisplay}</td>
                <td>${item.itensQtd} itens</td>
                <td><span class="badge-payment ${payClass}">${item.pagamento}</span></td>
                <td><span class="trx-value">${formatCurrency(item.total)}</span></td>
                <td><span class="status-badge concluida">Concluída</span></td>
            `;

            elTableBody.appendChild(tr);
        });

        // Atualiza indicadores de paginação
        elPaginationInfo.textContent = `Mostrando ${startIndex + 1}-${endIndex} de ${totalItems} transações`;
        
        elPrevPageBtn.disabled = currentTablePage === 1;
        elNextPageBtn.disabled = currentTablePage === totalPages;
    }

    // Handlers de Paginação
    elPrevPageBtn.addEventListener('click', () => {
        if (currentTablePage > 1) {
            currentTablePage--;
            renderTransactionsTable();
        }
    });

    elNextPageBtn.addEventListener('click', () => {
        const totalPages = Math.ceil(filteredTransactions.length / tableItemsPerPage);
        if (currentTablePage < totalPages) {
            currentTablePage++;
            renderTransactionsTable();
        }
    });

    // Filtro/Pesquisa local da Tabela
    function filtrarTabela() {
        const termo = elTableSearch.value.trim().toLowerCase();
        vendas = JSON.parse(localStorage.getItem('mercadinho_vendas')) || [];
        
        filteredTransactions = vendas.filter(item => {
            const matchesId = item.id.toLowerCase().includes(termo);
            const matchesPayment = item.pagamento.toLowerCase().includes(termo);
            return matchesId || matchesPayment;
        });

        currentTablePage = 1;
        renderTransactionsTable();
    }

    elTableSearch.addEventListener('input', filtrarTabela);

    // -------------------------------------------------------------------------
    // 9. CONTROLES DO HEADER (Busca Global, Dropdown de Branch)
    // -------------------------------------------------------------------------
    // Pesquisa Global: Replica para a barra de pesquisa da tabela e rola até ela
    elGlobalSearch.addEventListener('input', (e) => {
        const val = e.target.value;
        elTableSearch.value = val;
        filtrarTabela();
    });

    // Seletor de Branch (Filial)
    elBranchSelect.addEventListener('change', (e) => {
        const branchName = e.target.options[e.target.selectedIndex].text;
        showToast("Filial Alterada", `Você mudou para ${branchName}. Dados simulados carregados.`, "info");
        
        // Simula uma pequena variação nos dados dependendo da filial escolhida
        calcularMetricas();
        if (e.target.value !== "main") {
            // Varia levemente as métricas visuais
            const currentSalesVal = parseFloat(elMetricTodaySales.textContent.replace(/[^\d,]/g, '').replace(',', '.'));
            elMetricTodaySales.textContent = formatCurrency(currentSalesVal * 0.75);
            elMetricEstimatedProfit.textContent = formatCurrency(currentSalesVal * 0.75 * 0.4);
            elMetricTicket.textContent = formatCurrency(62.40);
        }
    });

    // Atalho de Teclado '/' para focar Busca Global
    document.addEventListener('keydown', (e) => {
        if (e.key === '/' && document.activeElement !== elGlobalSearch && document.activeElement !== elTableSearch) {
            e.preventDefault();
            elGlobalSearch.focus();
            elGlobalSearch.select();
        }
    });

    // -------------------------------------------------------------------------
    // 10. SIMULAÇÃO DE EXPORTAÇÃO CSV DE VERDADE
    // -------------------------------------------------------------------------
    elBtnExport.addEventListener('click', () => {
        elBtnExport.disabled = true;
        const originalContent = elBtnExport.innerHTML;
        
        elBtnExport.innerHTML = `
            <svg class="spinner" width="16" height="16" viewBox="0 0 50 50" style="animation: spin 1s linear infinite; margin-right: 8px;">
                <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" stroke-width="5" stroke-dasharray="80, 200"></circle>
            </svg>
            Exportando CSV...
        `;

        setTimeout(() => {
            // Gera arquivo CSV real a partir dos dados do localStorage
            const vendasExport = JSON.parse(localStorage.getItem('mercadinho_vendas')) || [];
            
            let csvContent = "\uFEFF"; // BOM para acentuação excel
            csvContent += "ID Transacao,Data e Hora,Método Pagamento,Quantidade Itens,Valor Total,Status\n";

            vendasExport.forEach(v => {
                csvContent += `"${v.id}","${v.data}","${nfeEscape(v.pagamento)}",${v.itensQtd},${v.total},"Concluída"\n`;
            });

            // Dispara o download real no browser
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement("a");
            const url = URL.createObjectURL(blob);
            link.setAttribute("href", url);
            link.setAttribute("download", `relatorio_vendas_mercadinho_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Toast de Sucesso
            showToast("Relatório Concluído", "Relatório de vendas CSV gerado e baixado com sucesso!");
            
            // Restaura botão
            elBtnExport.disabled = false;
            elBtnExport.innerHTML = originalContent;
        }, 1500);
    });

    function nfeEscape(str) {
        return str.normalize('NFD').replace(/[\u0300-\u036f]/g, ""); // Remove acentos para segurança do CSV
    }

    // -------------------------------------------------------------------------
    // 11. SISTEMA DE ABERTURA / FECHAMENTO DE CAIXA
    // -------------------------------------------------------------------------
    function updateRegisterButtonUI() {
        caixa = JSON.parse(localStorage.getItem('mercadinho_caixa')) || { aberto: false, saldo: 0 };
        
        if (caixa.aberto) {
            elBtnRegisterOpen.classList.add('active-register');
            elRegisterStatusText.innerHTML = `Caixa: ${formatCurrency(caixa.saldo)}`;
            elBtnRegisterOpen.querySelector('svg').innerHTML = '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>'; // Cadeado Aberto SVG
        } else {
            elBtnRegisterOpen.classList.remove('active-register');
            elRegisterStatusText.textContent = "Abrir Caixa";
            elBtnRegisterOpen.querySelector('svg').innerHTML = '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>'; // Restaura cadeado normal
        }
    }

    elBtnRegisterOpen.addEventListener('click', () => {
        caixa = JSON.parse(localStorage.getItem('mercadinho_caixa')) || { aberto: false, saldo: 0 };
        
        if (!caixa.aberto) {
            // Abre Caixa
            const valorInicial = prompt("Digite o valor de fundo de caixa inicial (R$):", "150,00");
            if (valorInicial !== null) {
                const valorNumerico = parseFloat(valorInicial.replace('.', '').replace(',', '.'));
                if (!isNaN(valorNumerico) && valorNumerico >= 0) {
                    caixa.aberto = true;
                    caixa.saldo = valorNumerico;
                    localStorage.setItem('mercadinho_caixa', JSON.stringify(caixa));
                    updateRegisterButtonUI();
                    updateNotificationsDropdown();
                    showToast("Caixa Aberto", `Fundo de caixa definido em ${formatCurrency(valorNumerico)}. Bom trabalho!`);
                    
                    // Redireciona para o POS após breve delay
                    setTimeout(() => {
                        window.location.href = 'pos.html';
                    }, 800);
                } else {
                    alert("Valor inválido inserido!");
                }
            }
        } else {
            // Fecha Caixa
            const confirmClose = confirm(`Deseja fechar o caixa? Saldo atual acumulado: ${formatCurrency(caixa.saldo)}`);
            if (confirmClose) {
                caixa.aberto = false;
                caixa.saldo = 0;
                localStorage.setItem('mercadinho_caixa', JSON.stringify(caixa));
                updateRegisterButtonUI();
                updateNotificationsDropdown();
                showToast("Caixa Fechado", "O turno foi encerrado e o caixa foi fechado.", "info");
            }
        }
    });

    // -------------------------------------------------------------------------
    // 12. SINCRONIZAÇÃO EM TEMPO REAL COM O POS
    // -------------------------------------------------------------------------

    // Fingerprint da última venda conhecida (ID + data da venda mais recente)
    function getVendasFingerprint() {
        const dados = JSON.parse(localStorage.getItem('mercadinho_vendas') || '[]');
        if (dados.length === 0) return 'empty';
        const ultima = dados[dados.length - 1];
        return `${dados.length}_${ultima.id}_${ultima.data}`;
    }

    let lastFingerprint = getVendasFingerprint();

    // --- Opção 1: BroadcastChannel (funciona em http:// ou entre abas)
    try {
        const dashChannel = new BroadcastChannel('mercadinho_sync');
        dashChannel.onmessage = (e) => {
            if (e.data && e.data.tipo === 'nova_venda') {
                lastFingerprint = getVendasFingerprint();
                refreshAllData();
                showToast(
                    "💵 Nova Venda!",
                    `Venda de ${formatCurrency(e.data.venda.total)} registrada no caixa.`,
                    "success"
                );
            }
        };
    } catch(err) { /* Browser sem suporte, usa polling */ }

    // --- Opção 2: storage event (cross-tab em qualquer browser)
    window.addEventListener('storage', (e) => {
        if (e.key === 'mercadinho_vendas') {
            lastFingerprint = getVendasFingerprint();
            refreshAllData();
        }
    });

    // --- Opção 3: Polling a cada 2s com fingerprint (funciona SEMPRE, inclusive em file://)
    setInterval(() => {
        const currentFingerprint = getVendasFingerprint();
        if (currentFingerprint !== lastFingerprint) {
            lastFingerprint = currentFingerprint;
            refreshAllData();
            showToast("💵 Nova Venda!", "Transação registrada no caixa.", "success");
        }
    }, 2000);

    function refreshAllData() {
        // Recarrega dados locais
        vendas = JSON.parse(localStorage.getItem('mercadinho_vendas')) || [];
        produtos = JSON.parse(localStorage.getItem('mercadinho_produtos')) || [];
        caixa = JSON.parse(localStorage.getItem('mercadinho_caixa')) || { aberto: false, saldo: 0 };
        filteredTransactions = [...vendas];
        
        // Recalcula e redesenha tudo
        calcularMetricas();
        renderSalesChart(activeChartPeriod);
        renderPopularCategories();
        renderTransactionsTable();
        updateRegisterButtonUI();
        updateNotificationsDropdown();
    }

    // CSS Spinner Keyframe injected dynamically for easy use
    const styleSheet = document.createElement("style");
    styleSheet.innerText = `
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(styleSheet);

    // Inicialização da Tela
    refreshAllData();
});