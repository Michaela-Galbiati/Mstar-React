# MStar | Centro de operações
Aplicação de portfólio independente para ilustrar a gestão de estoque. Evolui os fluxos históricos de cadastro, entrada, saída, estoque e relatório mensal em um painel React moderno. Todos os produtos, valores, datas e movimentos são **fictícios**; não representa um cliente real nem operação comercial.

## Experiência
- `/#/painel` — indicadores calculados sobre o cenário e alertas de reposição.
- `/#/estoque` — busca por SKU/nome/posição e filtros de categoria/saldo.
- `/#/cadastro` — cadastro de produtos do catálogo fictício controlado.
- `/#/entrada` e `/#/saida` — validação de quantidade, saldo e histórico.
- `/#/movimentos` — trilha demonstrativa pesquisável por tipo e produto.
- `/#/relatorios` — comparação mensal, gráfico por categoria e CSV local.
- Armazenamento local de estado validado; opção explícita de restaurar o cenário. Sem autenticação, coleta de dados pessoais, APIs, e-mail, banco remoto ou pagamentos.

## Executar
Node 20.19+, 22.12+ ou 24. Na raiz: `npm ci`; `npm run dev`.

## Verificar
`npm test` (regras de estoque e persistência), `npm run build`, `npm run preview`. Com Playwright Python e Chromium instalados, executar `python tests/smoke.py` em paralelo à prévia.

## Publicar
O build Vite usa exclusivamente `demo/` como raiz e `publicDir:false`; envia somente `dist/`. A árvore legada continua no histórico do Git, não é importada nem publicada por este build. A configuração não exige variáveis de ambiente, serviço de dados nem credenciais. Não conectar ou publicar os serviços históricos sem revisão específica de segurança, revogação/rotação de credenciais eventualmente expostas e análise de dados e dependências.
