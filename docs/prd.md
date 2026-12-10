# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
FarmaGestão - Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web para gestão completa de farmácia com controle de acesso por ativação de licença de uso via API e compartilhamento de terminal em rede local. O sistema engloba ponto de venda (PDV) com venda sem estoque e tele-entrega, pré-vendas com atalhos de teclado e busca com foco inicial, controle de estoque com geração de pedido de faltas por demanda histórica, cálculo de comissões por grupos de produtos, conferência administrativa de caixa com aprovação e relatório de divergências, módulo de configuração e cálculo da Reforma Tributária (CBS, IBS, IS e regime de transição 2026/2027), integração com SNGPC, Portal da Drogaria, Epharma e Farmácia Popular, emissão de NF-e via webservice SEFAZ, programas de fidelidade e cashback, gestão de fornecedores e funcionários, aplicativo para entregadores, central de manutenção de dados com reparo automático e backup/restauração em JSON, telemedicina e controle financeiro completo.

## 2. Usuários e Cenários de Uso

### 2.1 Usuários-Alvo
- Administradores do sistema e gestores de TI da farmácia
- Contadores e gestores fiscais/financeiros
- Gerentes de farmácia
- Farmacêuticos responsáveis
- Vendedores/Atendentes de caixa e balcão
- Entregadores
- Clientes finais
- Gestores de filiais

### 2.2 Cenários Principais
- Configurar alíquotas padrão e parâmetros da Reforma Tributária (CBS, IBS, IS) e selecionar o regime de transição anual
- Parametrizar a classificação tributária e alíquotas específicas de CBS/IBS/IS no cadastro de produtos, com preenchimento facilitado via padrão da empresa
- Realizar simulações e testes da configuração tributária da Reforma nos módulos integrados (Farmácia Popular, SNGPC, Portal da Drogaria)
- Iniciar uma pré-venda rapidamente utilizando atalhos de teclado (F1, F2, F3, Esc) com foco imediato no campo de busca de produtos
- Realizar vendas no PDV e na pré-venda com apuração e gravação automática dos tributos novos (CBS, IBS, IS) por item, visualizando resumo comparativo
- Administrador auditar e conferir caixas fechados, confrontando valores esperados versus informados por meio de pagamento
- Cadastrar grupos de produtos com percentuais específicos de comissão para cálculo automático na venda do operador
- Gerar pedidos de compra sugeridos de produtos em falta calculados com base no histórico de demanda de vendas e estoque atual
- Ativar o sistema via chave serial validada por API e gerenciar terminais em rede local
- Executar saneamento, diagnóstico e reparo de dados corrompidos ou nulos nas tabelas
- Emitir NF-e, transmitir arquivos ao SNGPC e processar autorizações no Farmácia Popular e Epharma

## 3. Estrutura de Páginas e Funcionalidades

### 3.1 Estrutura de Páginas

```
├── Ativação de Licença (Bloqueio Inicial)
├── Cabeçalho Global (com Badge Acesso Terminais IP)
├── Tela de Recuperação Global (Tratamento Amigável de Falhas)
├── Login/Registro
├── Dashboard Principal
├── PDV/Caixa
├── Pré-Vendas (Busca em Foco e Atalhos F1/F2/F3/Esc)
├── Cadastros
│   ├── Clientes (com Gestão de Múltiplos Endereços)
│   ├── Produtos (com Aba Tributação 2027 CBS/IBS)
│   ├── Grupos de Produtos (Comissões)
│   ├── Fornecedores
│   ├── Funcionários
│   └── Filiais
├── Vendas
│   ├── Nova Venda
│   ├── Histórico de Vendas (com Detalhamento Tributário Atual vs Reforma)
│   ├── Crediário
│   └── Vendas por Delivery
├── Caixa
│   ├── Abertura de Caixa
│   ├── Fechamento de Caixa
│   └── Conferência de Caixa (Administrativa)
├── Financeiro
│   ├── Contas a Receber (Crediário)
│   └── Contas a Pagar
├── Estoque
│   ├── Controle de Produtos
│   ├── Controle de Validade
│   ├── Pedidos de Compra
│   │   ├── Pedidos Manuais
│   │   └── Sugestão de Faltas por Demanda
│   ├── Controle de Temperatura
│   └── Análise Preditiva de Demanda
├── Fiscal e Tributação
│   ├── Tributação / Reforma 2027 (CBS, IBS, IS e Transição)
│   ├── Notas Fiscais (Emissão NF-e e Histórico)
│   └── Simulação Tributária por Módulo
├── SNGPC
│   ├── Configuração de Credenciais
│   ├── Envio de Entradas e Saídas
│   └── Histórico de Envios
├── Portal da Drogaria
│   ├── Sincronização de Pedidos
│   └── Importação de NF de Entrada
├── Epharma
│   └── Processamento de Vendas e Elegibilidade
├── Farmácia Popular
│   └── Validação e Processamento
├── Programa de Fidelidade
│   └── Gestão de Pontos e Regras
├── Programa de Cashback
│   └── Gestão de Cashback
├── Prescrições Médicas e Manipulação
│   ├── Registro de Prescrições
│   └── Fórmulas e Produção
├── Telemedicina
│   └── Agendamentos e Consultas
├── Convênios
│   └── Cadastro e Vendas por Convênio
├── Comissões
│   ├── Cálculo e Relatórios por Vendedor
│   └── Relatórios por Grupo de Produtos
├── Entregas
│   └── Gestão e Despacho de Pedidos
├── Relatórios
│   ├── Vendas, Estoque e Faturamento
│   └── Exportações em PDF/Excel
└── Configurações
    ├── Tributação / Reforma 2027
    ├── Manutenção e Reparo de Dados
    ├── Parâmetros de Venda sem Estoque
    ├── Integrações e SEFAZ
    └── Perfis de Acesso
```

### 3.2 Funcionalidades por Página

#### 3.2.1 Ativação de Licença (Bloqueio Inicial)
- Bloqueio integral das páginas do sistema na ausência de licença válida
- Exibição de identificador do dispositivo (HWID/Device ID)
- Inserção de chave serial no formato `FARM-XXXX-XXXX-XXXX`
- Botão de validação online no endpoint `https://www.rdinformaticabh.online/api/validar`
- Gravação local da licença e data de expiração após validação positiva

#### 3.2.2 Cabeçalho Global
- Exibição do status da licença「Sistema Ativo」
- Badge「Acesso Terminais (IP)」com a URL local do servidor
- Botão de cópia rápida do endereço de rede local

#### 3.2.3 Tela de Recuperação Global
- Captura global de exceções de renderização
- Mensagem explicativa amigável e botões para「Reparar Dados Agora」e「Voltar ao Início」

#### 3.2.4 Login/Registro
- Login: autenticação de operadores por e-mail/usuário e senha
- Registro: criação e atribuição de perfis de operadores vinculados à unidade

#### 3.2.5 Dashboard Principal
- Indicadores operacionais: faturamento diário, produtos em falta/estoque baixo, itens a vencer e crediários
- Gráficos de vendas e desempenho por operador e filial

#### 3.2.6 Tributação / Reforma 2027 (Configuração e Transição)
- Acesso via menu lateral em Configurações ou Fiscal
- Seções e abas organizadas para definição dos parâmetros da empresa:
  - CBS (Contribuição sobre Bens e Serviços - Federal): alíquota padrão (%) e código de situação tributária (CST/CSOSN)
  - IBS (Imposto sobre Bens e Serviços - Estadual/Municipal): alíquota padrão (%) e código de classificação tributária
  - IS (Imposto Seletivo): ativação/desativação via opção e definição de alíquota específica (%)
  - Regime de Transição: seletor de ano de vigência (2026, 2027 e seguintes) para controle entre o modelo tributário atual (ICMS/PIS/COFINS) e o novo modelo (CBS/IBS/IS)
- Área de simulação e teste da parametrização tributária em módulos específicos: Farmácia Popular, SNGPC e Portal da Drogaria

#### 3.2.7 PDV/Caixa
- Busca de produtos por código de barras, nome ou balança
- Permissão configurável de inclusão de itens com estoque zerado ou negativo, com alerta visual de「Item Sem Estoque」
- Identificação de cliente e seleção de tele-entrega com múltiplos endereços
- Consulta e resgate de pontos e cashback
- Pagamento com múltiplas formas simultâneas (Dinheiro, Cartão, PIX, Crediário, Farmácia Popular, Epharma)
- Cálculo automático dos tributos da Reforma Tributária (CBS, IBS, IS) por item vendido de acordo com o regime ativo e alíquotas/benefícios do produto
- Exibição discreta de resumo tributário comparativo (Modelo Atual vs Novos Tributos) no fechamento e nos detalhes da venda
- Emissão de NF-e e impressão de comprovante contendo o espelho de tributos calculados

#### 3.2.8 Pré-Vendas
- Foco automático no campo de busca de produtos ao carregar a tela ou criar nova pré-venda
- Fluxo de adição priorizando digitação e busca antes da seleção de itens
- Suporte a atalhos de teclado:
  - `F1`: Criar nova pré-venda
  - `F2`: Alternar marcação de Tele-entrega
  - `F3`: Finalizar e enviar para o PDV
  - `Esc`: Fechar modal ou cancelar operação atual
- Barra de legenda fixa exibindo os atalhos disponíveis
- Cálculo preliminar dos tributos da Reforma Tributária por item na pré-venda
- Listagem de pré-vendas pendentes, edição inline e botão「Finalizar no PDV」

#### 3.2.9 Cadastros
- Clientes: dados cadastrais, limite de crédito e gerenciamento de múltiplos endereços (rotulados com Casa, Trabalho, Outro e principal)
- Produtos:
  - Cadastro de descrição, código de barras, preço de custo, preço de venda, estoque mínimo e atual
  - Vínculo a Grupo de Produtos, indicadores de controlado (SNGPC), termolábil e Farmácia Popular
  - Aba「Tributação 2027 (CBS/IBS)」:
    - Seletor de Classificação Tributária / Benefício: Tributação Integral, Redução de 60% (medicamentos/alimentos básicos), Alíquota Zero (Cesta Básica Nacional/medicamentos específicos), Isento e Imposto Seletivo
    - Campos específicos: Código de Classificação Tributária (`cClassTrib`), Alíquota CBS (%), Alíquota IBS (%) e Alíquota IS (%)
    - Botão「Puxar Padrão da Empresa」para carregar valores configurados globalmente, permitindo posterior edição manual por produto
- Grupos de Produtos: cadastro de categorias e definição do percentual de comissão padrão
- Fornecedores e Funcionários (com comissão base padrão do operador)
- Filiais da rede

#### 3.2.10 Vendas
- Histórico de Vendas com filtros por período, operador, canal e cancelamento justificado
- Detalhamento da venda com visualização individualizada dos valores calculados de CBS, IBS e IS por item e consolidados
- Módulo de Crediário com controle de parcelas e quitação

#### 3.2.11 Caixa e Conferência de Caixa
- Abertura de Caixa: registro de fundo de troco inicial
- Fechamento de Caixa: conferência cega pelo operador
- Conferência de Caixa (Administrador):
  - Comparativo entre Valores Esperados versus Valores Informados por forma de pagamento
  - Cálculo e destaque de divergências monetárias
  - Botão de「Aprovar Conferência」com registro de parecer do gestor e data/hora
  - Emissão de Relatório de Divergências de Caixa em PDF

#### 3.2.12 Financeiro
- Contas a Receber (Crediário) com carnês e controle de inadimplência
- Contas a Pagar: lançamentos de duplicatas de compras e despesas operacionais

#### 3.2.13 Estoque e Pedidos de Faltas
- Controle de movimentações, validade, perdas, transferências e temperatura
- Módulo de Pedidos de Compra:
  - Pedidos manuais de reposição para fornecedores cadastrados
  - Sugestão de Faltas por Demanda baseada no histórico de vendas, consumo médio diário e estoque mínimo

#### 3.2.14 Comissões
- Motor de cálculo de comissão considerando prioritariamente o percentual do Grupo de Produtos do item
- Aplicação do percentual base do Vendedor caso o produto não pertença a um grupo ou o percentual seja nulo (fallback)
- Relatórios de Comissões por Vendedor e por Grupo de Produtos

#### 3.2.15 Integrações de Saúde e Fiscais
- SNGPC: geração e transmissão de XML de movimentação de controlados
- Portal da Drogaria: sincronização e importação de notas fiscais de entrada
- Epharma e Farmácia Popular: consulta de elegibilidade, subsídios e relatórios de reembolso
- SEFAZ NF-e: emissão, cancelamento, reenvio e geração de DANFE com suporte aos campos tributários vigentes

#### 3.2.16 Configurações e Manutenção de Dados
- Manutenção e Reparo de Dados com diagnóstico e saneamento de tabelas
- Limpeza de cache local sem perda de registros salvos
- Exportação e restauração de backup completo em formato `.json` compatível com a nova estrutura tributária
- Parâmetro global: permitir/bloquear venda e pré-venda de produtos sem estoque
- Gestão de Perfis de Acesso

## 4. Regras de Negócio e Lógica

### 4.1 Configuração e Cálculo da Reforma Tributária (CBS, IBS, IS)
- O sistema permite definir alíquotas padrão da empresa para CBS e IBS, além de habilitar o IS e definir sua alíquota
- O seletor de Regime de Transição define o comportamento dos cálculos fiscais por ano de vigência (ex.: 2026 com alíquotas de teste de CBS 0,9% e IBS 0,1%; 2027 com transição ampliada ou modelo híbrido com ICMS/PIS/COFINS)
- No cadastro de produto, ao acionar「Puxar Padrão da Empresa」, os campos de CBS, IBS e IS assumem os valores padrões globais, podendo ser customizados pelo usuário
- Aplicação de benefícios tributários no cálculo por item:
  - Tributação Integral: aplica alíquotas cheias de CBS e IBS
  - Redução de 60%: alíquota efetiva = alíquota base * 0,40
  - Alíquota Zero / Isento: alíquotas efetivas de CBS e IBS = 0%
  - Imposto Seletivo (IS): incide apenas em produtos marcados com incidência de IS sobre o valor líquido do item
- Os valores calculados de CBS, IBS e IS de cada item são totalizados e armazenados de forma retrocompatível na estrutura da venda

### 4.2 Venda de Produtos sem Estoque
- Quando a opção de permitir venda sem estoque estiver ativa, o sistema não bloqueia itens com quantidade <= 0 no PDV ou na Pré-Venda
- Em cada item adicionado sem saldo, é exibido o badge visual「Sem Estoque」
- O estoque é debitado na finalização, ficando com saldo negativo quando aplicável

### 4.3 Fluxo e Atalhos na Pré-Venda
- Ao abrir a tela de Pré-Vendas ou pressionar `F1`, o sistema foca automaticamente no campo de pesquisa de produto
- Atalho `F2` alterna o status para tele-entrega
- Atalho `F3` finaliza e envia a pré-venda para o PDV
- Atalho `Esc` fecha modais ou limpa a operação atual
- Legenda fixa de atalhos permanece visível na tela

### 4.4 Cálculo de Comissão por Grupos de Produtos e Fallback
- Se o produto tiver Grupo de Produtos com percentual definido (> 0), utiliza-se o percentual do grupo
- Se o produto não tiver grupo ou o percentual for zero/nulo, aplica-se a comissão base do vendedor (fallback)

### 4.5 Conferência de Caixa Administrativa
- Exclusiva para perfil Administrador
- Comparação entre valor esperado (sistema) e informado (fechamento cego) por meio de pagamento
- Aprovação gera registro imutável com ID do administrador, data/hora e parecer

### 4.6 Sugestão de Pedido de Faltas por Demanda
- Análise do histórico de vendas: `Média Diária = Total de Unidades Vendidas no Período / Dias do Período`
- Sugestão: `Quantidade Sugerida = (Média Diária * Dias de Cobertura Desejados) - Estoque Atual` para itens zerados ou abaixo do estoque mínimo

### 4.7 Manutenção, Reparo e Retrocompatibilidade de Dados
- O saneador de dados normaliza valores nulos/corrompidos para 0 e preserva registros legados sem campos tributários novos, preenchendo-os com valores padrão sem quebrar a integridade das tabelas

## 5. Exceções e Situações de Contorno

| Situação | Tratamento |
|---|---|
| Produto antigo sem campos da Reforma Tributária | Tratar com fallback para o padrão da empresa configurado ou valores zerados, mantendo funcionamento normal |
| Ano de vigência fiscal alterado nas configurações | Recalcular automaticamente os cálculos das novas vendas a partir da confirmação, sem alterar vendas já finalizadas |
| Tentativa de venda de item com estoque zerado com trava ativada | Bloquear inclusão e notificar falta de estoque ao operador |
| Tentativa de venda de item com estoque zerado com trava desativada | Permitir inclusão, exibir badge「Sem Estoque」e registrar saldo negativo |
| Usuário não administrador tentando acessar a Conferência de Caixa | Negar acesso e redirecionar para a tela inicial com aviso de permissão insuficiente |
| Grupo de produto sem comissão cadastrada | Aplicar automaticamente a comissão padrão cadastrada no vendedor |
| Vendedor e grupo sem comissão | Registrar percentual de comissão de 0% para o item |
| Falha inesperada durante execução de rotina | Exibir tela amigável de recuperação com opção de reparo de dados |
| Chave serial inválida ou expirada | Manter bloqueio e apresentar tela de ativação de licença |

## 6. Critérios de Aceitação

1. O administrador acessa a tela「Tributação / Reforma 2027」no menu Configurações ou Fiscal, define as alíquotas padrão de CBS, IBS, IS, seleciona o ano de vigência da transição e salva os parâmetros com sucesso
2. Na tela de simulação tributária, o usuário testa a parametrização configurada para os fluxos de Farmácia Popular, SNGPC e Portal da Drogaria, visualizando o cálculo correspondente de CBS, IBS e IS
3. No cadastro e edição de produtos, a aba「Tributação 2027 (CBS/IBS)」permite selecionar o benefício tributário (Integral, Redução 60%, Alíquota Zero, Isento, IS), preencher o `cClassTrib`, preencher as alíquotas e carregar valores automaticamente via botão「Puxar Padrão da Empresa」
4. Ao lançar itens no PDV e na Pré-Venda, o sistema apura o valor de CBS, IBS e IS de cada produto conforme alíquotas e reduções configuradas, salvando os dados fiscais na venda e exibindo o resumo tributário comparativo
5. Ao acessar a tela de Pré-Vendas, o campo de busca de produtos recebe foco automático para digitação imediata, e os atalhos F1, F2, F3 e Esc executam suas respectivas ações
6. Com a permissão de venda sem estoque habilitada, o PDV e a Pré-Venda aceitam itens com estoque zerado ou negativo, exibindo badge visual de「Sem Estoque」na listagem do carrinho
7. O administrador acessa a tela de Conferência de Caixa, visualiza o comparativo de valores esperados versus informados por meio de pagamento, identifica sobras/faltas e conclui a aprovação registrando a conferência no histórico
8. O sistema calcula a comissão do vendedor aplicando o percentual configurado no Grupo de Produtos do item vendido e, na ausência deste, aplica o percentual de comissão cadastrado no funcionário (fallback)
9. A rotina de Manutenção e Reparo de Dados varre a base de dados, normaliza valores nulos nas novas colunas tributárias e preserva a retrocompatibilidade com vendas e cadastros prévios
10. O sistema bloqueia terminais sem licença ativa e valida a chave serial online no endpoint de licenças, permitindo operação offline enquanto a data for válida

## 7. Funcionalidades Não Implementadas Nesta Versão

- Gestão hospitalar e controle de leitos de internação
- Emissão de NFC-e com SAT Fiscal físico dedicado
- Reconhecimento facial para autenticação de operadores
- Sistema nativo de videoconferência para telemedicina