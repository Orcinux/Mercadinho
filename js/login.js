document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('loginForm');
    const passwordInput = document.getElementById('password');
    const togglePasswordButton = document.getElementById('togglePassword');

    // Funcionalidade de Mostrar/Ocultar Senha
    togglePasswordButton.addEventListener('click', () => {
        const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passwordInput.setAttribute('type', type);
        
        // Alterna o ícone visualmente (simulação simples)
        togglePasswordButton.textContent = type === 'password' ? '👁' : '🙈';
    });

    // Simulação do Envio do Formulário
    loginForm.addEventListener('submit', (event) => {
        event.preventDefault(); // Evita que a página recarregue

        const email = document.getElementById('email').value;
        const password = passwordInput.value;

        // Como é um protótipo, vamos aceitar qualquer login para facilitar os testes,
        // mas exibimos no console para fins de portfólio.
        console.log('Tentativa de login com:', { email, password });

        // Simula um pequeno delay para dar realismo (efeito de carregamento)
        const submitButton = loginForm.querySelector('.btn-submit');
        submitButton.textContent = 'Autenticando...';
        submitButton.disabled = true;

        setTimeout(() => {
            // Redireciona para o arquivo do Dashboard Geral
            window.location.href = 'dashboard.html';
        }, 1000); 
    });
});