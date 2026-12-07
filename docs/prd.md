# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
FarmaGestão - Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web para gestão completa de farmácia com controle de acesso por ativação de licença de uso via API e compartilhamento de terminal em rede local. O sistema engloba ponto de venda (PDV) com venda sem estoque e tele-entrega, pré-vendas com atalhos de teclado e busca com foco inicial, controle de estoque com geração de pedido de faltas por demanda histórica, cálculo de comissões por grupos de produtos, conferência administrativa de caixa com aprovação e relatório de divergências, integração com SNGPC, Portal da Drogaria, Epharma e Farmácia Popular, emissão de NF-e via webservice SEFAZ, programas de fidelidade e cashback, gestão de fornecedores e funcionários, aplicativo para entregadores, central de manutenção de dados com reparo automático e backup/restauração em JSON, telemedicina e controle financeiro completo.

## 2. Usuários e Cenários de Uso

### 2.1 Usuários-Alvo
- Administradores do sistema e gestores de TI da farmácia
- Gerentes de farmácia
- Farmacêuticos responsáveis
- Vendedores/Atendentes de caixa e balcão
- Entregadores
- Clientes finais
- Gestores de filiais

### 2.2 Cenários Principais
- Iniciar uma pré-venda rapidamente utilizando atalhos de teclado (F1, F2, F3, Esc) com foco imediato no campo de busca de produtos
- Realizar vendas no PDV e na pré-venda incluindo itens com estoque zerado ou negativo, acompanhados de aviso visual de item em falta
- Gerar pedidos de compra sugeridos de produtos em falta calculados com base no histórico de demanda de vendas e estoque atual
- Administrador auditar e conferir caixas fechados, confrontando valores esperados versus informados por meio de pagamento e registrando a aprovação formal
- Cadastrar grupos de produtos com percentuais específicos de comissão para cálculo automático na venda do operador com fallback para a comissão padrão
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
│   ├── Produtos
│   ├── Grupos de Produtos (Comissões)
│   ├── Fornecedores
│   ├── Funcionários
│   └── Filiais
├── Vendas
│   ├── Nova Venda
│   ├── Histórico de Vendas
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
├── Notas Fiscais
│   ├── Emissão NF-e
│   └── Histórico de Notas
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

#### 3.2.6 PDV/Caixa
- Busca de produtos por código de barras, nome ou balança
- Permissão configurável de inclusão de itens com estoque zerado ou negativo, apresentando badge/alerta visual explícito de「Item Sem Estoque」no carrinho
- Identificação de cliente e seleção de tele-entrega com múltiplos endereços cadastrados
- Consulta e resgate de pontos e cashback
- Pagamento com múltiplas formas simultâneas (Dinheiro, Cartão, PIX, Crediário, Farmácia Popular, Epharma)
- Cálculo automático de troco e comissão do atendente associada aos itens
- Emissão de NF-e e impressão de comprovante

#### 3.2.7 Pré-Vendas
- Foco automático no campo de busca de produtos ao carregar a tela ou criar nova pré-venda
- Fluxo de adição priorizando digitação e busca antes da seleção de itens
- Suporte a atalhos de teclado:
  - `F1`: Criar nova pré-venda
  - `F2`: Alternar marcação de Tele-entrega
  - `F3`: Finalizar e enviar para o PDV
  - `Esc`: Fechar modal ou cancelar operação atual
- Barra de legenda fixa exibindo os atalhos disponíveis e suas respectivas ações
- Permissão para inclusão de produtos sem estoque com alerta visual de falta no item
- Listagem de pré-vendas pendentes, edição inline e botão「Finalizar no PDV」

#### 3.2.8 Cadastros
- Clientes: dados cadastrais, limite de crédito e gerenciamento de múltiplos endereços (rotulados com Casa, Trabalho, Outro e seleção de principal)
- Produtos:
  - Cadastro de descrição, código de barras, preço de custo, preço de venda, estoque mínimo e atual
  - Vínculo obrigatório ou opcional a um Grupo de Produtos
  - Indicadores de controlado (SNGPC), termolábil e Farmácia Popular
- Grupos de Produtos:
  - Cadastro de categorias/grupos de mercadorias (ex.: Genéricos, Similares, Perfumaria, Éticos)
  - Definição do percentual de comissão padrão do grupo de produtos
  - Listagem com quantidade de produtos associados e opção de ajuste em lote de comissão
- Fornecedores e Funcionários (com comissão base padrão do operador)
- Filiais da rede

#### 3.2.9 Vendas
- Histórico de Vendas com filtros por período, operador, canal (balcão/tele-entrega) e cancelamento justificado
- Módulo de Crediário com controle de parcelas e quitação

#### 3.2.10 Caixa e Conferência de Caixa
- Abertura de Caixa: registro de fundo de troco inicial
- Fechamento de Caixa: conferência cega pelo operador, preenchendo os valores apurados sem ver o total do sistema
- Conferência de Caixa (Módulo Exclusivo para Administrador):
  - Painel exclusivo acessível apenas por perfis administradores
  - Comparativo detalhado lado a lado entre Valores Esperados (registrados no sistema) versus Valores Informados (digitados pelo operador) por forma de pagamento (Dinheiro, Cartão Débito, Cartão Crédito, PIX, Crediário, Convênios)
  - Cálculo e destaque de divergências monetárias (sobra ou falta)
  - Botão de「Aprovar Conferência」com registro de parecer do gestor, data/hora e assinatura digital do administrador
  - Emissão de Relatório de Divergências de Caixa em formato para impressão/PDF

#### 3.2.11 Financeiro
- Contas a Receber (Crediário) com carnês e controle de inadimplência
- Contas a Pagar: lançamentos de duplicatas de compras e despesas operacionais

#### 3.2.12 Estoque e Pedidos de Faltas
- Controle de movimentações, perdas e transferências
- Controle de validade e temperatura
- Módulo de Pedidos de Compra:
  - Pedidos manuais de reposição para fornecedores cadastrados
  - Sugestão de Faltas por Demanda:
    - Painel que analisa o histórico de vendas de um período selecionado (ex.: últimos 30, 60 ou 90 dias) e identifica produtos com estoque abaixo do ponto de reposição ou zerados
    - Cálculo automático da média de consumo diário e sugestão de quantidade a comprar considerando o estoque atual e prazo de reposição
    - Listagem com filtro por fornecedor, grupo de produtos e curva de demanda
    - Botão para converter a sugestão diretamente em Pedido de Compra consolidado

#### 3.2.13 Comissões
- Motor de cálculo de comissão considerando prioritariamente o percentual do Grupo de Produtos de cada item vendido
- Aplicação do percentual base do Vendedor caso o produto não pertença a um grupo ou o grupo possua percentual zerado/nulo (regra de fallback)
- Relatório de Comissões por Vendedor: totalização de vendas, percentual médio aplicado e valor líquido a pagar no período
- Relatório de Comissões por Grupo de Produtos: análise de volume vendido e comissão gerada por categoria de mercadoria

#### 3.2.14 Integrações de Saúde e Fiscais
- SNGPC: geração e transmissão de XML de movimentação de controlados
- Portal da Drogaria: sincronização e importação de notas fiscais de entrada
- Epharma e Farmácia Popular: consulta de elegibilidade, subsídios e relatórios de reembolso
- SEFAZ NF-e: emissão, cancelamento, reenvio e geração de DANFE em PDF

#### 3.2.15 Configurações e Manutenção de Dados
- Manutenção e Reparo de Dados com diagnóstico de tabelas (Clientes, Produtos, Grupos, Vendas, Pré-Vendas, Caixa, Estoque e Usuários)
- Limpeza de cache local sem perda de registros salvos
- Exportação e restauração de backup completo em formato `.json`
- Parâmetro global: permitir/bloquear venda e pré-venda de produtos com estoque zerado/negativo
- Gestão de Perfis de Acesso com restrição de acesso ao módulo de Conferência de Caixa

## 4. Regras de Negócio e Lógica

### 4.1 Venda de Produtos sem Estoque
- Quando a opção de permitir venda sem estoque estiver ativa nas configurações, o sistema não bloqueia a adição de itens com quantidade <= 0 ao carrinho no PDV ou na Pré-Venda
- Em cada item adicionado sem saldo em estoque, o sistema exibe um badge visual「Sem Estoque」na linha do produto
- O estoque do produto é debitado normalmente na finalização da venda, ficando com saldo negativo caso aplicável, alimentando a rotina de pedidos de falta

### 4.2 Fluxo e Atalhos na Pré-Venda
- Ao abrir a tela de Pré-Vendas ou pressionar `F1`, o sistema inicializa uma nova sessão e posiciona o foco do cursor automaticamente no campo de pesquisa de produto
- O operador digita o nome ou código de barras e seleciona o item via teclado ou clique
- Atalho `F2` alterna o status do pedido para tele-entrega, abrindo o seletor de endereços do cliente
- Atalho `F3` executa a validação e grava a pré-venda, liberando-a para resgate no PDV
- Atalho `Esc` fecha telas modais abertas ou limpa o formulário em edição
- A legenda com todos os atalhos disponíveis permanece visível no rodapé ou cabeçalho da tela de Pré-Venda

### 4.3 Cálculo de Comissão por Grupos de Produtos e Fallback
- Cada produto cadastrado pode estar associado a um Grupo de Produtos
- No momento da venda, para cada item comercializado, o percentual de comissão é calculado da seguinte forma:
  - Se o produto estiver associado a um Grupo de Produtos e este grupo possuir percentual de comissão definido (> 0), utiliza-se o percentual do grupo
  - Se o produto não possuir grupo associado ou o grupo estiver com percentual zero/nulo, o sistema aplica o percentual de comissão cadastrado na ficha do Vendedor (regra de fallback)
- O valor da comissão do item é o resultado da multiplicação entre o subtotal líquido do item e o percentual apurado

### 4.4 Conferência de Caixa Administrativa
- Apenas usuários com perfil de Administrador possuem acesso ao módulo de Conferência de Caixa
- O sistema compara o valor registrado nas movimentações do sistema (esperado) com o valor digitado pelo operador no fechamento cego (informado) para cada modalidade (Dinheiro, Cartão, PIX, etc.)
- A tela apresenta o saldo de divergência (Diferença = Informado - Esperado)
- A aprovação da conferência gera um registro de auditoria imutável contendo o ID do administrador, data/hora da homologação e parecer descritivo

### 4.5 Sugestão de Pedido de Faltas por Demanda
- O sistema analisa o histórico de vendas de um intervalo selecionado para calcular a média diária de saída de cada produto:
  `Média Diária = Total de Unidades Vendidas no Período / Dias do Período`
- O sistema identifica itens com estoque atual menor ou igual ao estoque mínimo ou zerados/negativos
- A sugestão de compra é calculada considerando o estoque de segurança e o tempo de reposição parametrizado:
  `Quantidade Sugerida = (Média Diária * Dias de Cobertura Desejados) - Estoque Atual`
- A listagem permite ao comprador ajustar as quantidades antes de gerar o pedido de compra final para o fornecedor

### 4.6 Manutenção e Reparo Automático de Dados
- O reparador de tabelas verifica e substitui valores numéricos nulos ou corrompidos por 0 em todas as entidades (Clientes, Produtos, Grupos, Vendas, Pré-Vendas, Caixa, Estoque e Usuários)
- Atribui novos UUIDs para registros órfãos ou duplicados e restaura integridade de datas e status padrão

## 5. Exceções e Situações de Contorno

| Situação | Tratamento |
|---|---|
| Tentativa de venda de item com estoque zerado com trava ativada | Bloquear inclusão e notificar falta de estoque ao operador |
| Tentativa de venda de item com estoque zerado com trava desativada | Permitir inclusão, exibir badge「Sem Estoque」e registrar saldo negativo |
| Usuário não administrador tentando acessar a Conferência de Caixa | Negar acesso e redirecionar para a tela inicial com aviso de permissão insuficiente |
| Grupo de produto sem percentual de comissão cadastrado | Aplicar automaticamente o percentual padrão do vendedor responsável |
| Vendedor sem percentual de comissão próprio e grupo sem percentual | Registrar percentual de comissão de 0% para o item |
| Produto com histórico de vendas insuficiente para cálculo de faltas | Sugerir quantidade necessária para atingir o estoque mínimo cadastrado |
| Tecla de atalho pressionada com modal aberto na pré-venda | Executar ação contextual correspondente ou ignorar atalhos globais em favor do modal |
| Falha inesperada durante execução de rotina | Exibir tela amigável de recuperação com opção de reparo de dados |
| Chave serial inválida ou expirada | Manter bloqueio e apresentar tela de ativação de licença |

## 6. Critérios de Aceitação

1. Ao acessar a tela de Pré-Vendas, o campo de busca de produtos recebe foco automático para digitação imediata, e os atalhos F1 (nova pré-venda), F2 (tele-entrega), F3 (finalizar) e Esc (fechar) executam suas ações conforme a legenda visível na interface
2. Com a permissão de venda sem estoque habilitada, o PDV e a Pré-Venda aceitam itens com estoque zerado ou negativo, exibindo badge visual de「Sem Estoque」na listagem do carrinho
3. O administrador acessa a tela de Conferência de Caixa, visualiza o comparativo discriminado de valores esperados versus informados por meio de pagamento, identifica sobras/faltas e conclui a aprovação registrando a conferência no histórico
4. O sistema calcula a comissão do vendedor aplicando o percentual configurado no Grupo de Produtos do item vendido e, na ausência deste, aplica o percentual de comissão cadastrado no funcionário (fallback), disponibilizando relatórios por vendedor e por grupo
5. O módulo de Pedido de Faltas analisa o histórico de consumo, calcula a demanda média diária e sugere a quantidade necessária para compra de itens zerados ou abaixo do estoque mínimo, permitindo a geração de pedido de compra
6. A rotina de Manutenção e Reparo de Dados varre o banco, normaliza valores nulos ou corrompidos para 0 nas tabelas e emite relatório quantitativo de correções
7. O sistema bloqueia terminais sem licença ativa e valida a chave serial online no endpoint de licenças, permitindo operação offline enquanto a data for válida
8. O cabeçalho global exibe o badge「Acesso Terminais (IP)」com a URL local e permite a cópia rápida para compartilhamento de rede

## 7. Funcionalidades Não Implementadas Nesta Versão

- Gestão hospitalar e controle de leitos de internação
- Emissão de NFC-e com SAT Fiscal físico dedicado
- Reconhecimento facial para autenticação de operadores
- Sistema nativo de videoconferência para telemedicina