# WebGestor Pro

ERP local para uma agência de criação de sites, desenvolvido com React, Vite, TypeScript, Tailwind CSS, Lucide e date-fns. Clientes, projetos, cobranças, despesas e configurações são armazenados no `localStorage` do navegador.

## Recursos

- **Acesso local e demonstração:** primeiro acesso permite definir e-mail e senha; não há credenciais embutidas. O Modo Demonstração carrega uma massa fictícia em armazenamento separado.
- **Visão Geral:** faturamento recebido, lucro líquido, MRR previsto, inadimplência da competência e alertas de vencimento.
- **Projetos & Sites:** cadastro e acompanhamento de Orçamento, Em Criação e Publicado/Ativo.
- **Clientes Salvos:** nome, empresa, WhatsApp, projeto/site, link, mensalidade e status.
- **Contas a Receber:** taxa fixa de implantação, primeira mensalidade em 30 dias, baixa com renovação recorrente em 30 dias, mensagens de cobrança via WhatsApp e Pix.
- **Contas a Pagar:** registro de despesas, vencimento, baixa e categorias operacionais.
- **Relatórios & DRE:** fechamento por mês, novos clientes, extratos, exportação CSV e gráfico de receita versus despesa nos seis meses até a competência selecionada.
- **Configurações:** chave Pix, valores padrão e backup/restauração JSON validado.

## Privacidade e armazenamento

O acesso por e-mail/senha é apenas uma barreira visual, não autenticação segura. As credenciais ficam em texto no `localStorage` e os dados permanecem somente neste navegador; não há servidor, sincronização ou recuperação de senha. Contas antigas que ainda usam nome de usuário podem migrar informando um e-mail e a senha atual; o identificador anterior não é removido.

O Modo Demonstração usa chaves próprias com sufixo `_demo` e não lê nem substitui as chaves do espaço real. Os dados fictícios são criados apenas na primeira entrada e mantidos entre sessões. O backup exportado contém somente os dados do modo atual; não inclui as credenciais. A restauração exige JSON válido, modo correspondente e confirmação, e não altera o espaço oposto.

As chaves históricas do projeto continuam sendo usadas pelo espaço real:

- `gestao_pagamentos_config`
- `gestao_pagamentos_charges`
- `gestao_pagamentos_clients`

Projetos e despesas usam `gestao_pagamentos_projects` e `gestao_pagamentos_expenses`. Os registros antigos de clientes e cobranças permanecem preservados; na primeira abertura, clientes salvos existentes são convertidos em registros de projeto quando ainda não há projetos. Clientes adicionados manualmente e novos projetos de cobrança também aparecem na lista de projetos. Registros pagos antigos sem `paidAt` continuam usando a data de vencimento como referência nos relatórios.

## Desenvolvimento

Requisitos: Node.js 18+ e npm.

```bash
npm install
npm run dev
```

Build e pré-visualização:

```bash
npm run build
npm run preview
```
