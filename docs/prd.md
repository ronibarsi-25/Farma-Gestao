# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
FarmaGestão - Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web responsiva para gestão integral de farmácias e drogarias, contemplando ponto de venda (PDV), pré-venda mobile com envio direto ao caixa, caderno digital de faltas, assistente inteligente de pedidos de reposição, fichário de clientes e convênios, balanço de estoque com loja aberta, consulta ágil de preços e estoque, emissão de notas fiscais, conferência e relatórios consolidados de caixa, controle granular de acesso por perfis, suporte à Reforma Tributária (CBS, IBS, IS) e integrações do setor farmacêutico.

## 2. Usuários e Cenários de Uso

### 2.1 Usuários-Alvo
- Administradores e gerentes de farmácia
- Farmacêuticos responsáveis
- Balconistas e operadores de pré-venda
- Operadores de caixa (PDV)
- Gestores de compras e estoque
- Gestores fiscais e contábeis

### 2.2 Cenários Principais
- Realizar pré-venda via smartphone ou terminal de balcão e encaminhar instantaneamente para finalização no caixa físico.
- Consultar preços, localização e saldo de estoque de produtos em tempo real por nome ou código de barras.
- Registrar demandas não atendidas no Caderno de Faltas com indicação de prioridade e quantidade solicitada.
- Gerar pedidos de compra sugeridos pelo Assistente de Pedidos cruzando estoque mínimo, faltas registradas e giro de vendas.
- Realizar contagem física de estoque através do Balanço Loja Aberta sem interromper as vendas diárias.
- Consultar o Fichário do cliente para verificar histórico de compras, limite de crédito e contas em aberto.
- Emitir relatório consolidado de caixa detalhando aberturas, suprimentos, sangrias, vendas e fechamentos.
- Gerenciar permissões de acesso por perfil para cada módulo operacional e administrativo.

## 3. Estrutura de Páginas e Funcionalidades

### 3.1 Estrutura de Páginas

```
├── Login e Autenticação
├── Dashboard Operacional
├── PDV (Caixa)
├── Pré-Vendas
│   ├── Nova Pré-Venda (Web/Mobile)
│   └── Fila de Pré-Vendas Pendentes
├── Consulta de Preços
├── Fichário de Clientes
├── Cadastros
│   ├── Clientes
│   ├── Produtos (com Tributação 2027 CBS/IBS)
│   ├── Grupos de Produtos (Comissões)
│   ├── Fornecedores
│   └── Filiais
├── Estoque e Inventário
│   ├── Controle Geral de Estoque
│   ├── Caderno de Faltas
│   ├── Assistente de Pedidos de Reposição
│   ├── Pedidos de Compra
│   ├── Balanço Loja Aberta (Inventário Contínuo)
│   └── Controle de Validade e Temperatura
├── Caixa e Financeiro
│   ├── Operações de Caixa (Abertura, Sangria, Suprimento, Fechamento)
│   ├── Relatório Consolidado de Caixa
│   ├── Conferência Administrativa de Caixa
│   └── Contas a Pagar e Receber (Crediário)
├── Fiscal
│   ├── Emissão e Histórico de NF-e
│   ├── Tributação / Reforma 2027 (CBS, IBS, IS)
│   └── Simulação Tributária por Módulo
├── Integrações Farmacêuticas
│   ├── SNGPC (Medicamentos Controlados)
│   ├── Farmácia Popular
│   ├── Epharma
│   └── Portal da Drogaria
├── Relatórios Gerenciais
│   ├── Vendas, Faturamento e Comissões
│   └── Curva ABC e Giro de Estoque
└── Configurações e Segurança
    ├── Controle de Acesso e Perfis
    ├── Parâmetros Gerais (Venda sem Estoque, etc.)
    └── Manutenção de Dados e Backup
```

### 3.2 Funcionalidades por Página

#### 3.2.1 Login e Autenticação
- Autenticação por e-mail/usuário e senha com controle de sessão.
- Bloqueio de acesso a recursos não autorizados com base no perfil atribuído.

#### 3.2.2 Dashboard Operacional
- Painel com indicadores diários: total de vendas, faturamento, itens em falta, contagens de balanço pendentes e alertas de crediário.
- Acesso rápido aos módulos principais (Pré-Venda, Consulta de Preços, Faltas, Balanço e Caixa).

#### 3.2.3 PDV (Caixa)
- Leitura rápida de código de barras ou busca por descrição.
- Importação direta de pré-vendas pendentes para liquidação imediata.
- Inclusão de itens sem estoque quando parametrizado no sistema, com alerta visual.
- Suporte a múltiplas formas de pagamento (Dinheiro, Cartão, PIX, Crediário, Farmácia Popular, Epharma).
- Cálculo automático dos tributos vigentes e da Reforma Tributária (CBS, IBS, IS) por item.
- Emissão de documento fiscal e comprovante de venda.

#### 3.2.4 Pré-Vendas (Web e Dispositivos Móveis)
- Interface responsiva adaptada para operação em smartphones e terminais móveis de balcão.
- Campo de busca de produtos com foco automático inicial para digitação rápida.
- Atalhos de teclado em terminais desktop (`F1` para nova venda, `F2` para tele-entrega, `F3` para enviar ao caixa, `Esc` para cancelar).
- Seleção de cliente, tele-entrega ou retirada balcão.
- Botão「Encaminhar ao Caixa」: envia a pré-venda instantaneamente para a fila do PDV com status pendente de pagamento.
- Gerenciamento de fila de pré-vendas com cancelamento, edição ou reenvio.

#### 3.2.5 Consulta de Preços
- Tela dedicada de consulta rápida acessível por atalho ou botão fixo.
- Busca por código de barras, código interno, nome comercial ou princípio ativo.
- Exibição destacada de: Preço de Tabela, Preço Promocional, Estoque Atual por Filial, Localização Física (Prateleira/Gaveta) e Princípio Ativo.

#### 3.2.6 Fichário de Clientes
- Centralização da ficha integral do cliente com busca por CPF, nome ou código.
- Exibição de limite de crédito, saldo devedor atual, títulos em aberto e parcelas a vencer no crediário.
- Histórico completo de compras e pré-vendas com detalhamento de itens adquiridos e datas.
- Registro de observações comerciais, restrições e convênios vinculados.

#### 3.2.7 Caderno de Faltas
- Registro manual ou automático de produtos procurados por clientes e não encontrados no estoque.
- Campos de registro: Produto (cadastrado ou descrição avulsa), Quantidade Solicitada, Nível de Prioridade (Alta, Média, Baixa), Cliente Interessado, Operador e Status (Pendente, Em Pedido, Atendido, Cancelado).
- Filtros por período, prioridade, status e fornecedor.
- Integração direta com o Assistente de Pedidos para conversão de faltas em compras.

#### 3.2.8 Assistente de Pedidos de Reposição
- Motor de sugestão de compras baseado no cruzamento de: Saldo Atual de Estoque, Estoque Mínimo/Segurança, Média Diária de Vendas (Giro) e Itens Registrados no Caderno de Faltas.
- Geração de sugestão agrupada por Fornecedor ou Fabricante.
- Ajuste manual das quantidades sugeridas antes da confirmação.
- Exportação ou conversão direta da sugestão em Pedido de Compra formal.

#### 3.2.9 Balanço Loja Aberta (Inventário Contínuo)
- Realização de inventário e contagem física sem necessidade de interrupção das vendas ou fechamento do estabelecimento.
- Abertura de sessões de contagem por setor, prateleira, grupo de produtos ou lista específica.
- Algoritmo de compensação automática: vendas realizadas durante o período da contagem são computadas no saldo teórico final.
- Apuração de divergências (Quantidade Física vs Quantidade Contábil Ajustada) com cálculo do impacto financeiro (sobra/falta).
- Botão de aplicação de ajustes com justificativa obrigatória e registro de auditoria.

#### 3.2.10 Cadastros
- Clientes: dados pessoais/empresariais, múltiplos endereços (casa, trabalho, entrega), convênios e limite de crediário.
- Produtos: código de barras, descrição, fabricante, preço de custo, margem, preço de venda, estoque mínimo, localização, grupo e aba de Tributação 2027 (CBS/IBS/IS, código `cClassTrib`, alíquotas e botão「Puxar Padrão da Empresa」).
- Grupos de Produtos: categorização e taxa de comissão percentual por grupo.
- Fornecedores, Funcionários e Filiais.

#### 3.2.11 Caixa e Relatório Consolidado
- Registro de Abertura de Caixa (fundo de troco), Sangrias (retiradas) e Suprimentos (aportes) com justificativa.
- Fechamento de Caixa cego pelo operador com declaração de valores por forma de pagamento.
- Relatório Consolidado de Caixa: visualização integrada de todo o ciclo do caixa (valor inicial, total de sangrias, total de suprimentos, vendas discriminadas por meio de pagamento, saldo esperado, saldo declarado e diferença apurada).
- Conferência Administrativa com aprovação formal, parecer do gestor e geração de relatório em PDF.

#### 3.2.12 Fiscal e Tributação
- Emissão, cancelamento, inutilização e consulta de NF-e via webservice SEFAZ.
- Módulo de configuração da Reforma Tributária (CBS, IBS, IS) com alíquotas padrão e seletor de regime de transição anual.
- Simulação tributária para validação de regras em vendas normais e convênios/PBM.

#### 3.2.13 Integrações do Setor Farmacêutico
- SNGPC: escrituração e geração de arquivos de movimentação de medicamentos controlados e antimicrobianos.
- Farmácia Popular: autorização de transações, validação de CRM/receita e relatório de estorno/reembolso.
- Epharma e PBMs: consulta de elegibilidade de convênios, descontos subsidiados e autorização de venda.
- Portal da Drogaria: sincronização de pedidos e importação de notas fiscais de entrada.

#### 3.2.14 Controle de Acesso e Segurança
- Gestão de Perfis de Acesso (Administrador, Gerente, Farmacêutico, Balconista, Caixa, Estoquista).
- Matriz de permissões com controle granular por módulo: Leitura, Inclusão, Edição, Exclusão e Operações Especiais (conceder desconto, aprovar balanço, sangria, conferência de caixa).
- Manutenção e saneamento de registros com persistência e integridade em banco de dados central.

## 4. Regras de Negócio e Lógica

### 4.1 Ciclo de Pré-Venda e Envio ao Caixa
- A pré-venda gerada no celular ou terminal web registra os itens, quantidades, valores e identificação do cliente/atendente.
- Ao acionar「Encaminhar ao Caixa」, a pré-venda assume o status「Pendente no Caixa」e gera um identificador único de chamada.
- O operador do PDV importa a pré-venda pelo código ou seleção em lista; os itens são carregados no PDV para recebimento.
- O estoque físico é reservado temporariamente e baixado definitivamente apenas no momento da conclusão do pagamento no PDV.

### 4.2 Caderno de Faltas e Assistente de Pedidos
- Cada registro no Caderno de Faltas incrementa o contador de demanda reprimida do produto.
- O Assistente de Pedidos calcula a quantidade de reposição sugerida com base na fórmula: `Qtd Sugerida = (Consumo Médio Diário * Dias de Cobertura) + Qtd em Falta + Estoque de Segurança - Estoque Atual - Pedidos Já Emitidos em Trânsito`.
- Ao gerar um pedido de compra que contenha produtos do Caderno de Faltas, o status desses itens de falta é atualizado automaticamente para「Em Pedido」.

### 4.3 Balanço Loja Aberta e Compensação de Vendas
- Ao iniciar a contagem de um item, o sistema registra o carimbo de data/hora inicial.
- Quantidade Teórica Final = `Estoque no Início da Sessão - Vendas Faturadas Durante a Contagem + Devoluções/Entradas Durante a Contagem`.
- Divergência Apurada = `Quantidade Física Contada - Quantidade Teórica Final`.
- A aprovação do balanço ajusta o estoque no banco de dados para a quantidade física apurada e gera lançamento contábil de ajuste de inventário.

### 4.4 Consulta Rápida de Preços
- A tela de consulta opera de forma não bloqueante e independente de vendas em andamento.
- Apresenta sempre o preço final vigente (considerando promoções ativas) e o saldo disponível em estoque.

### 4.5 Consolidação e Relatório de Caixa
- O Relatório Consolidado de Caixa computa: `Saldo Final Esperado = Fundo Inicial + Total Suprimentos + Total Vendas (Dinheiro) - Total Sangrias`.
- Vendas em meios eletrônicos (Cartão, PIX, Crediário, Farmácia Popular) são totalizadas em seções segregadas para conferência de comprovantes e lotes.

### 4.6 Controle Granular de Acesso
- Todo endpoint e tela operacional valida o perfil do usuário logado antes de liberar a visualização ou ação.
- Operações críticas (descontos acima do limite, cancelamento de venda, sangria e ajuste de estoque) exigem autorização de perfil com permissão correspondente.

### 4.7 Regras da Reforma Tributária (CBS, IBS, IS)
- Aplicação de alíquotas conforme classificação do produto: Integral, Redução de 60% (alíquota base * 0,40), Alíquota Zero (0%) e incidência de IS quando assinalado.
- Persistência das informações tributárias calculadas por item no registro da venda no banco de dados.

## 5. Exceções e Situações de Contorno

| Situação | Tratamento |
|---|---|
| Pré-venda importada no PDV contém item cujo estoque se esgotou | Se a venda sem estoque estiver permitida, exibe aviso e prossegue; caso contrário, bloqueia a finalização até ajuste |
| Venda realizada simultaneamente à contagem no Balanço Loja Aberta | O motor de inventário compensa a baixa da venda no saldo teórico sem gerar falsa divergência |
| Produto buscado no PDV/Consulta de Preços não cadastrado | Exibe alerta e oferece atalho direto para registro no Caderno de Faltas ou Cadastro de Produtos |
| Operador sem permissão tenta realizar sangria ou aprovar balanço | Solicita liberação por credenciais de supervisor/administrador ou nega a operação |
| Divergência identificada no fechamento de caixa | Exibe a diferença no Relatório Consolidado e marca a conferência como pendente de parecer administrativo |
| Tentativa de cadastrar produto com falta já existente em aberto | Incrementa a quantidade solicitada na falta existente e atualiza a data da última procura |

## 6. Critérios de Aceitação

1. O balconista cria uma pré-venda em dispositivo móvel ou desktop, adiciona itens e aciona「Encaminhar ao Caixa」, disponibilizando-a imediatamente na listagem de importação do PDV.
2. O operador do PDV localiza e importa a pré-venda pendente, processa as formas de pagamento informadas e conclui a venda com baixa de estoque e emissão fiscal.
3. O usuário realiza a Consulta de Preços informando código de barras ou descrição e obtém em menos de 1 segundo o preço de venda, promoções, localização física e estoque atual.
4. O usuário registra uma demanda não atendida no Caderno de Faltas com produto, quantidade, prioridade e status, visualizando o registro na listagem com filtros operacionais.
5. O Assistente de Pedidos calcula e exibe a sugestão de compras cruzando estoque mínimo, giro médio diário e demandas do Caderno de Faltas, permitindo edição e geração de pedido.
6. O responsável executa a contagem de itens na funcionalidade Balanço Loja Aberta com movimentação de vendas em paralelo, apura as divergências líquidas compensadas e aplica os ajustes de estoque.
7. A consulta ao Fichário do Cliente exibe dados cadastrais, limite de crédito disponível, parcelas de crediário em aberto e histórico detalhado de compras anteriores.
8. O Relatório Consolidado de Caixa apresenta o extrato completo da sessão de caixa contendo valor de abertura, suprimentos, sangrias, vendas por modalidade de pagamento e divergências apuradas.
9. O módulo de Controle de Acesso permite criar perfis e configurar permissões específicas por módulo, bloqueando telas e botões de usuários sem a devida autorização.
10. A estrutura de dados grava todas as movimentações de pré-vendas, faltas, balanços, caixas e tributos em banco de dados centralizado de forma retrocompatível.

## 7. Funcionalidades Não Implementadas Nesta Versão

- Módulo hospitalar de dispensação em leito e controle de enfermagem
- Emissão de cupom fiscal via SAT físico dedicado
- Reconhecimento facial para login de operadores
- Sistema de transmissão de vídeo ao vivo para consultas de telemedicina