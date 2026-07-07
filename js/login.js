document.addEventListener('DOMContentLoaded', () => {

    // ── CREDENCIAIS DO PROTÓTIPO ─────────────────────────────────────────────
    // Em produção real, isso seria validado no backend.
    // Aceita qualquer e-mail válido + senha com 6+ caracteres.

    // ── REFERÊNCIAS DO DOM ───────────────────────────────────────────────────
    const loginForm       = document.getElementById('loginForm');
    const emailInput      = document.getElementById('email');
    const passwordInput   = document.getElementById('password');
    const togglePasswordBtn = document.getElementById('togglePassword');
    const rememberMeCheckbox = document.getElementById('rememberMe');
    const btnSubmit       = document.getElementById('btnSubmit');
    const btnText         = document.getElementById('btnText');
    const btnArrow        = document.getElementById('btnArrow');
    const btnSpinner      = document.getElementById('btnSpinner');

    // Grupos de campo para injeção de erros
    const fieldEmail    = document.getElementById('field-email');
    const fieldPassword = document.getElementById('field-password');
    const errorEmail    = document.getElementById('email-error');
    const errorPassword = document.getElementById('password-error');

    // ── 1. PERSISTÊNCIA: Lembrar E-mail ─────────────────────────────────────
    const savedEmail = localStorage.getItem('mercadinho_remembered_email');
    if (savedEmail) {
        emailInput.value = savedEmail;
        rememberMeCheckbox.checked = true;
    }

    // ── 2. VALIDAÇÃO ─────────────────────────────────────────────────────────
    // Regex padrão para e-mail (RFC 5322 simplificado)
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    /**
     * Exibe mensagem de erro em um campo específico.
     * @param {HTMLElement} fieldEl - O .field-group
     * @param {HTMLElement} errorEl - O .field-error span
     * @param {string}      msg     - Mensagem a exibir
     */
    function setError(fieldEl, errorEl, msg) {
        fieldEl.classList.add('has-error');
        errorEl.textContent = msg;
    }

    /**
     * Remove o estado de erro de um campo.
     * @param {HTMLElement} fieldEl
     * @param {HTMLElement} errorEl
     */
    function clearError(fieldEl, errorEl) {
        fieldEl.classList.remove('has-error');
        errorEl.textContent = '';
    }

    /**
     * Valida todos os campos e retorna true se o formulário está ok.
     * @returns {boolean}
     */
    function validateForm() {
        let isValid = true;

        // Valida e-mail
        const emailVal = emailInput.value.trim();
        if (!emailVal) {
            setError(fieldEmail, errorEmail, 'O e-mail é obrigatório.');
            isValid = false;
        } else if (!EMAIL_REGEX.test(emailVal)) {
            setError(fieldEmail, errorEmail, 'Informe um e-mail válido (ex: nome@empresa.com).');
            isValid = false;
        } else {
            clearError(fieldEmail, errorEmail);
        }

        // Valida senha
        const passVal = passwordInput.value;
        if (!passVal) {
            setError(fieldPassword, errorPassword, 'A senha é obrigatória.');
            isValid = false;
        } else if (passVal.length < 6) {
            setError(fieldPassword, errorPassword, 'A senha deve ter pelo menos 6 caracteres.');
            isValid = false;
        } else {
            clearError(fieldPassword, errorPassword);
        }

        return isValid;
    }

    // Limpa erros em tempo real quando o usuário digita (UX suave)
    emailInput.addEventListener('input', () => {
        if (fieldEmail.classList.contains('has-error')) {
            clearError(fieldEmail, errorEmail);
        }
    });

    passwordInput.addEventListener('input', () => {
        if (fieldPassword.classList.contains('has-error')) {
            clearError(fieldPassword, errorPassword);
        }
    });

    // ── 3. TOGGLE DE SENHA ───────────────────────────────────────────────────
    const eyeOpen   = document.getElementById('eyeOpen');
    const eyeClosed = document.getElementById('eyeClosed');

    togglePasswordBtn.addEventListener('click', () => {
        const isPassword = passwordInput.type === 'password';

        // Alterna o tipo do input
        passwordInput.type = isPassword ? 'text' : 'password';

        // Troca os ícones SVG com display toggle
        eyeOpen.style.display   = isPassword ? 'none' : 'block';
        eyeClosed.style.display = isPassword ? 'block' : 'none';

        // Atualiza aria-label para acessibilidade
        togglePasswordBtn.setAttribute(
            'aria-label',
            isPassword ? 'Ocultar senha' : 'Mostrar senha'
        );

        // Mantém o foco no input após o clique
        passwordInput.focus();
    });

    // ── 4. SUBMIT E SIMULAÇÃO DE LOADING ────────────────────────────────────
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // Executa validação antes de prosseguir
        const isValid = validateForm();
        if (!isValid) {
            // Foca no primeiro campo com erro
            if (fieldEmail.classList.contains('has-error')) emailInput.focus();
            else passwordInput.focus();
            return;
        }

        // ── Persistência do e-mail ──
        if (rememberMeCheckbox.checked) {
            localStorage.setItem('mercadinho_remembered_email', emailInput.value.trim());
        } else {
            localStorage.removeItem('mercadinho_remembered_email');
        }

        // ── Estado de loading ──
        setLoadingState(true);

        // Simula delay de autenticação (1.5s)
        setTimeout(() => {
            // Em protótipos: qualquer login válido é aceito
            window.location.href = 'dashboard.html';
        }, 1500);
    });

    // ── 5. HELPERS DE ESTADO DO BOTÃO ────────────────────────────────────────
    /**
     * Alterna o botão entre estado normal e estado de loading.
     * @param {boolean} loading
     */
    function setLoadingState(loading) {
        if (loading) {
            btnSubmit.disabled = true;
            btnText.textContent = 'Autenticando...';
            btnArrow.style.display   = 'none';
            btnSpinner.style.display = 'block';
        } else {
            btnSubmit.disabled = false;
            btnText.textContent = 'Entrar no Painel';
            btnArrow.style.display   = 'block';
            btnSpinner.style.display = 'none';
        }
    }

    // ── 6. LINK "ESQUECEU A SENHA" ────────────────────────────────────────────
    // Simula um feedback visual (toast-like) sem redirecionar
    const forgotLink = document.querySelector('.forgot-link');
    if (forgotLink) {
        forgotLink.addEventListener('click', (e) => {
            e.preventDefault();
            const emailVal = emailInput.value.trim();
            if (emailVal && EMAIL_REGEX.test(emailVal)) {
                showInlineMessage(`Link de redefinição enviado para ${emailVal}`, 'success');
            } else {
                emailInput.focus();
                setError(fieldEmail, errorEmail, 'Informe seu e-mail para redefinir a senha.');
            }
        });
    }

    /**
     * Exibe uma mensagem inline de feedback debaixo do botão.
     * @param {string} msg
     * @param {'success'|'error'} type
     */
    function showInlineMessage(msg, type) {
        // Remove mensagem anterior se existir
        const prev = document.getElementById('inline-msg');
        if (prev) prev.remove();

        const msgEl = document.createElement('p');
        msgEl.id = 'inline-msg';
        msgEl.textContent = msg;
        msgEl.style.cssText = `
            font-size: 12px;
            font-weight: 500;
            text-align: center;
            margin-top: 14px;
            padding: 10px 14px;
            border-radius: 8px;
            animation: fade-in 0.3s ease;
            ${type === 'success'
                ? 'color: #065f46; background: #d1fae5; border: 1px solid #a7f3d0;'
                : 'color: #991b1b; background: #fee2e2; border: 1px solid #fca5a5;'}
        `;

        loginForm.appendChild(msgEl);

        // Remove após 4s
        setTimeout(() => msgEl.remove(), 4000);
    }

});