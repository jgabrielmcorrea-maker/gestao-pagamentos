# Gestão Financeira - Agência de Criação de Sites

Aplicação web completa para gestão financeira de uma agência de criação de sites, desenvolvida com React, Vite, Tailwind CSS e Lucide Icons. Todos os dados são salvos localmente no navegador utilizando localStorage.

## Tecnologias Utilizadas

- **React 18.3** - Biblioteca JavaScript para construção de interfaces de usuário
- **Vite 5.3** - Build tool e dev server extremamente rápido
- **TypeScript 5.5** - Supertipo de JavaScript para maior segurança e tipagem estática
- **Tailwind CSS 3.4** - Framework CSS utilitário para estilização rápida
- **Lucide React 0.400** - Biblioteca de ícones modernos e consistentes
- **date-fns 3.6** - Biblioteca para manipulação de datas

## Funcionalidades

### 1. Gestão de Clientes
Cadastro local de clientes com nome, WhatsApp com DDD, projeto/site, mensalidade acordada e status ativo/inativo.
- O WhatsApp é normalizado para somente dígitos e identifica clientes, evitando cadastros duplicados.
- Clientes ativos podem ser selecionados no formulário para preencher os dados da cobrança; clientes inativos não aparecem na seleção.
- Ao salvar um novo projeto, um cliente ainda não cadastrado é salvo automaticamente.
- Clientes podem ser criados, editados, inativados ou excluídos sem remover cobranças existentes.

### 2. Configurações Rápidas
Modal de configurações acessível através do botão "Configurações" no cabeçalho, permitindo salvar:
- **Chave Pix** padrão para envio nas mensagens de cobrança
- **Valor Padrão da Taxa Fixa** (inicial: R$ 200,00)
- **Valor Padrão de Mensalidade** (inicial: R$ 149,00)

Todas as configurações são persistidas no localStorage.

### 3. Dashboard com KPIs em Tempo Real
Quatro cards no topo da aplicação exibindo indicadores calculados dinamicamente:
- **Total Recebido**: Soma de todas as cobranças com status "Pago"
- **A Receber**: Soma das cobranças com status "Pendente"
- **Atrasado**: Soma das cobranças vencidas (data menor que hoje) com status "Pendente"
- **MRR (Monthly Recurring Revenue)**: Receita recorrente mensal ativa baseada em mensalidades pagas no mês atual

### 4. Formulário Inteligente de Cobranças
Formulário com campos para:
- Nome do Cliente
- WhatsApp (apenas números com DDD, validado automaticamente)
- Tipo de Cobrança
- Descrição do serviço
- Data de Vencimento

#### Comportamento por Tipo de Cobrança:

**Novo Projeto (Taxa Fixa + Mensalidade)**
- Exibe dois campos numéricos lado a lado editáveis:
  - Taxa Fixa / Implantação (preenchida com o padrão configurado)
  - Valor da Mensalidade (preenchido com o padrão configurado)
- Ao salvar, cria:
  - Uma cobrança única da taxa fixa na data selecionada
  - A 1ª mensalidade recorrente agendada para +30 dias

**Apenas Mensalidade**
- Exibe um campo de valor editável (sugerindo o padrão configurado)
- Marca a cobrança como recorrente automaticamente

**Cobrança Avulsa / Única**
- Exibe um campo de valor livre
- Não gera recorrência

### 5. Tabela de Cobranças
Tabela completa com as seguintes funcionalidades:
- **Busca por nome do cliente** em tempo real
- **Filtro por status**: Todos, Pendentes, Atrasados, Pagos
- Ordenação por data de vencimento (mais recentes primeiro)
- Exibição de todas as informações relevantes: cliente, tipo, descrição, vencimento, valor e status

### 6. Ações na Tabela

**Dar Baixa**
- Marca a cobrança como "Pago"
- Se a cobrança for recorrente, agenda automaticamente a próxima mensalidade para 30 dias após a baixa
- Mantém exatamente o valor da mensalidade configurada para aquele cliente
- Incrementa o contador de mês da recorrência

**Cobrar no WhatsApp**
- Abre a API oficial do WhatsApp (`wa.me/55` + DDD + número)
- Mensagem pré-formatada contendo:
  - Nome do cliente
  - Descrição do serviço
  - Valor formatado em BRL (R$)
  - Data de vencimento
  - Chave Pix salva nas configurações

**Excluir**
- Remove a cobrança do sistema
- Requer confirmação antes da exclusão

### 7. Fechamento Mensal e Relatórios Administrativos
- Filtro de competência por mês/ano, iniciado no mês atual.
- Cards de faturamento realizado, previsto, implantação, receita recorrente, novos clientes, ticket médio e inadimplência, com fórmulas descritas na interface.
- Lista de clientes cujo primeiro projeto foi registrado na competência e extrato de cobranças vencidas ou baixadas no período.
- Exportação CSV com separador `;`, BOM UTF-8 e conteúdo escapado para Excel.
- Gráfico de faturamento realizado dos seis meses até a competência selecionada.
- Cobranças pagas novas registram `paidAt`; registros antigos sem essa data usam o vencimento como referência para receita realizada.

## Arquitetura do Projeto

```
gestao-pagamentos/
├── src/
│   ├── components/
│   │   ├── ConfigModal.tsx      # Modal de configurações
│   │   ├── ClientsModal.tsx     # Cadastro e gerenciamento de clientes
│   │   ├── Dashboard.tsx        # Componente dos KPIs
│   │   ├── ChargeForm.tsx       # Formulário de cobranças
│   │   ├── ChargesTable.tsx     # Tabela com busca e filtros
│   │   └── MonthlyReports.tsx   # Fechamento mensal e relatórios
│   ├── types.ts                 # Interfaces e tipos TypeScript
│   ├── utils.ts                 # Funções auxiliares (localStorage, formatação)
│   ├── reporting.ts             # Cálculos do fechamento mensal
│   ├── App.tsx                  # Componente principal
│   ├── main.tsx                 # Entry point da aplicação
│   └── index.css                # Diretivas do Tailwind CSS
├── index.html                   # HTML template
├── package.json                 # Dependências do projeto
├── tsconfig.json               # Configuração do TypeScript
├── vite.config.ts               # Configuração do Vite
├── tailwind.config.js           # Configuração do Tailwind CSS
└── postcss.config.js            # Configuração do PostCSS
```

## Regras de Negócio

### Status das Cobranças
- **Pendente**: Cobrança não paga e vencimento futuro ou hoje
- **Atrasado**: Cobrança não paga com vencimento anterior a hoje
- **Pago**: Cobrança já quitada

Os status são atualizados automaticamente ao carregar a aplicação.

### Recorrência
- Cobranças marcadas como recorrentes geram automaticamente a próxima parcela ao serem pagas
- O valor da mensalidade é mantido consistente entre todas as parcelas de um mesmo cliente
- Cada parcela tem um contador de mês para rastreamento

### Persistência de Dados
- Todos os dados são salvos no localStorage do navegador
- A data de baixa (`paidAt`) é adicionada ao registro quando uma cobrança é paga; o campo é opcional para preservar registros antigos.
- Chaves utilizadas:
  - `gestao_pagamentos_config`: Configurações do sistema
  - `gestao_pagamentos_charges`: Lista de cobranças
  - `gestao_pagamentos_clients`: Clientes salvos

## Como Rodar o Projeto

### Pré-requisitos
- Node.js (versão 18 ou superior)
- npm ou yarn

### Instalação

1. Clone o repositório:
```bash
git clone <url-do-repositorio>
cd gestao-pagamentos
```

2. Instale as dependências:
```bash
npm install
```

### Desenvolvimento

Execute o servidor de desenvolvimento:
```bash
npm run dev
```

A aplicação estará disponível em `http://localhost:5173`

### Build para Produção

Crie uma versão otimizada para produção:
```bash
npm run build
```

Os arquivos gerados estarão na pasta `dist`.

### Preview da Build

Para testar a build de produção localmente:
```bash
npm run preview
```

## Licença

Este projeto foi desenvolvido para uso interno da agência de criação de sites.
