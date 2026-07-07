document.addEventListener('DOMContentLoaded', () => {
    // Simulação de clique no botão de Exportar
    const btnExportar = document.querySelector('.btn-primary');
    btnExportar.addEventListener('click', () => {
        btnExportar.textContent = 'Gerando PDF...';
        setTimeout(() => {
            alert('Relatório exportado com sucesso!');
            btnExportar.textContent = '📤 Exportar';
        }, 1500);
    });

    // Simulação de abertura de caixa
    const btnRegister = document.querySelector('.btn-register-open');
    btnRegister.addEventListener('click', () => {
        const valor = prompt('Digite o valor inicial do fundo de caixa:');
        if(valor) {
            alert(`Caixa aberto com R$ ${valor}. Boas vendas!`);
            window.location.href = 'pos.html'; // Redireciona para o PDV
        }
    });

    // Efeito de hover interativo nas barras do gráfico
    const bars = document.querySelectorAll('.bar');
    bars.forEach(bar => {
        bar.addEventListener('mouseenter', () => {
            bar.style.opacity = '0.8';
        });
        bar.addEventListener('mouseleave', () => {
            bar.style.opacity = '1';
        });
    });
});