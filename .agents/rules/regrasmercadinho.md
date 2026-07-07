---
trigger: always_on
---

1. REGRAS DE DESIGN (CSS e UI/UX):

- Estética Premium: Use sombras suaves e difusas (`box-shadow`), bordas levemente arredondadas (`border-radius: 12px` a `16px`) e garanta respiro entre os elementos (paddings generosos).
- Micro-interações: Adicione efeitos de `hover` em todos os botões, cards e links (mudança sutil de cor ou transição de `transform: translateY(-2px)` com `transition: all 0.2s ease`).
- Tipografia: Continue usando a fonte 'Inter'. Garanta uma hierarquia clara usando pesos diferentes (ex: 400 para texto, 600 para subtítulos, 700 para números principais).
- Cores: Mantenha a paleta baseada no verde principal (`#006c52`), usando tons mais claros para fundos de ícones e alertas de status.
- Responsividade: O layout deve se adaptar graciosamente se a janela do desktop for redimensionada (use Flexbox e CSS Grid).

2. REGRAS DE FUNCIONALIDADE (JavaScript Puro):

- Dados Dinâmicos: Remova os valores estáticos (ex: R$ 4.250,80) do HTML. Crie um objeto/array no JavaScript simulando um banco de dados e faça o JS injetar esses valores na tela ao carregar.
- Gráfico Funcional: O gráfico de barras deve ser gerado pelo JavaScript com base em um array de dados semanais. Calcule a altura (`height %`) de cada barra dinamicamente.
- Integração com POS: Adicione uma lógica que leia o `localStorage` do navegador. Se uma venda for finalizada na tela do POS, o valor de "Vendas Hoje" no Dashboard deve ser atualizado automaticamente.
- Botões Interativos: O botão de "Exportar" deve simular o download de um arquivo (com mudança de estado "Carregando..."). O seletor de "Hoje/Esta Semana" deve alterar os números da tela.

3. FORMATO DE SAÍDA:

- Forneça os blocos de código separados: `dashboard.html`, `css/dashboard.css` e `js/dashboard.js`.
- Escreva um código limpo, comentado e modular.
- Não utilize frameworks (como React ou Tailwind), utilize apenas Vanilla JS e CSS puro com variáveis (`:root`).
