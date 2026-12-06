# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
FarmaGestão - Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web para gestão completa de farmácia com controle de acesso por ativação de licença de uso via API e compartilhamento de terminal em rede local. O sistema engloba ponto de venda (PDV) com suporte a tele-entrega e múltiplos endereços por cliente, controle de estoque, integração com SNGPC, Portal da Drogaria, Epharma e Farmácia Popular, emissão de NF-e via webservice SEFAZ, gestão de pré-vendas, programa de fidelidade e cashback, gestão de fornecedores e funcionários, controle de comissões, aplicativo para entregadores, exportação de backup de dados em JSON, dashboard analítico, telemedicina, manipulação, abertura/fechamento de caixa, conferência de caixa, crediário e contas a pagar. Acesso protegido por chave serial com validação online e operação offline até a data de expiração.

## 2. Usuários e Cenários de Uso

### 2.1 Usuários-Alvo
- Administradores do sistema e gestores de TI da farmácia
- Gerentes de farmácia
- Farmacêuticos responsáveis
- Vendedores/Atendentes de caixa e balcão
- Entregadores
- Clientes finais
- Gestores de múltiplas filiais

### 2.2 Cenários Principais
- Ativar o sistema pela primeira vez ou renovar licença expirada via chave serial validada pelo serviço de licenças
- Copiar o endereço de acesso local no cabeçalho para abrir o sistema em terminais adicionais da rede
- Realizar vendas no PDV com seleção de tele-entrega, vinculando e selecionando entre os múltiplos endereços cadastrados do cliente (Casa, Trabalho, Outro)
- Cadastrar e gerenciar clientes com múltiplos endereços e identificação de endereço principal
- Processar vendas com Farmácia Popular, Epharma, convênios e crediário
- Controlar estoque, lotes e validade de medicamentos, transmitindo movimentações de controlados ao SNGPC
- Emitir notas fiscais eletrônicas via SEFAZ e gerar DANFE em PDF
- Abrir e fechar caixa com conferência cega e relatório de diferenças
- Exportar backup completo dos dados do sistema em arquivo .json nas configurações

## 3. Estrutura de Páginas e Funcionalidades

### 3.1 Estrutura de Páginas

```
├── Ativação de Licença (Bloqueio Inicial)
├── Cabeçalho Global (com Badge Acesso Terminais IP)
├── Login/Registro
├── Dashboard Principal
├── PDV/Caixa
├── Pré-Vendas
├── Cadastros
│   ├── Clientes (com Gestão de Múltiplos Endereços)
│   ├── Produtos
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
│   └── Conferência de Caixa
├── Financeiro
│   ├── Contas a Receber (Crediário)
│   └── Contas a Pagar
├── Estoque
│   ├── Controle de Produtos
│   ├── Controle de Validade
│   ├── Pedidos de Compra
│   ├── Controle de Temperatura
│   └── Análise Preditiva de Demanda
├── SNGPC
│   ├── Configuração de Credenciais
│   ├── Envio de Entradas
│   ├── Envio de Saídas
│   ├── Histórico de Envios
│   └── Visualização de XML
├── Portal da Drogaria
│   ├── Sincronização de Pedidos
│   ├── Consulta de Preços
│   └── Importação de NF de Entrada
├── Epharma
│   ├── Consulta de Elegibilidade
│   └── Processamento de Vendas
├── Farmácia Popular
│   ├── Validação de Elegibilidade
│   ├── Processamento de Vendas
│   └── Relatórios de Reembolso
├── Notas Fiscais
│   ├── Emissão NF-e
│   └── Histórico de Notas
├── Programa de Fidelidade
│   ├── Gestão de Pontos
│   └── Regras do Programa
├── Programa de Cashback
│   ├── Gestão de Cashback
│   └── Regras de Cashback
├── Prescrições Médicas
│   ├── Registro de Prescrições
│   └── Consulta de Prescrições
├── Receituário de Manipulação
│   ├── Cadastro de Fórmulas
│   ├── Pedidos de Manipulação
│   └── Controle de Produção
├── Telemedicina
│   ├── Agendamento de Consultas
│   └── Histórico de Consultas
├── Convênios
│   ├── Cadastro de Planos
│   └── Vendas por Convênio
├── Comissões
│   ├── Cálculo de Comissões
│   └── Relatórios de Comissões
├── Controle de Ponto
│   ├── Registro de Ponto
│   └── Relatórios de Frequência
├── Entregas
│   └── Gestão de Entregas
├── Marketing
│   ├── Campanhas Promocionais
│   └── Segmentação de Clientes
├── Catálogo Online
│   ├── Produtos Disponíveis
│   ├── Carrinho de Compras
│   └── Agendamento de Retirada
├── Logística Reversa
│   ├── Registro de Devolução
│   └── Controle de Descarte
├── Treinamento
│   ├── Módulos de Treinamento
│   └── Avaliações
├── Chatbot
│   └── Atendimento Automatizado
├── Relatórios
│   ├── Exportação de Dados
│   └── Relatórios Consolidados por Filial
└── Configurações
    ├── Backup de Dados (Download .json)
    ├── Integrações
    ├── Notificações
    ├── Contabilidade
    ├── Balanças Eletrônicas
    ├── SEFAZ NF-e
    └── Perfis de Acesso
```

### 3.2 Funcionalidades por Página

#### 3.2.1 Ativação de Licença (Bloqueio Inicial)
- Bloquear o acesso às telas do sistema caso não exista licença válida e ativa gravada no dispositivo
- Exibir título「Ativação do Sistema - FarmaGestão」
- Exibir identificador único do dispositivo (HWID/Device ID)
- Campo de entrada para inserção da chave serial no formato `FARM-XXXX-XXXX-XXXX`
- Botão「Ativar Licença」para submissão e validação online no endpoint `https://www.rdinformaticabh.online/api/validar`
- Exibição de mensagens de retorno (sucesso, chave inválida, licença expirada ou erro de comunicação)
- Armazenamento local da chave e da data de validade da licença após validação bem-sucedida, liberando o acesso ao sistema

#### 3.2.2 Cabeçalho Global
- Exibição do status da licença「Sistema Ativo」
- Badge「Acesso Terminais (IP)」posicionado ao lado do status do sistema
- Exibição da URL de origem do servidor/aplicação local
- Botão de cópia rápida da URL para a área de transferência

#### 3.2.3 Login/Registro
- Login: autenticação de operadores por credenciais de acesso
- Registro: criação de conta de novos operadores vinculados à farmácia

#### 3.2.4 Dashboard Principal
- Exibição de indicadores com tratamento defensivo de valores: vendas diárias, produtos próximos ao vencimento, estoque baixo e crediários em aberto
- Gráficos de vendas, produtos mais vendidos e faturamento por filial
- Alertas operacionais e previsão de demanda

#### 3.2.5 PDV/Caixa
- Busca de produtos por código de barras, nome, categoria ou leitura de peso em balança
- Gerenciamento de itens no carrinho com cálculo de totais monetários protegidos contra valores nulos/indefinidos
- Identificação de cliente por CPF ou código
- Módulo de Tele-entrega:
  - Opção para marcar venda como tele-entrega
  - Busca e preenchimento automático dos endereços cadastrados do cliente selecionado
  - Seletor para escolher entre os múltiplos endereços do cliente (Casa, Trabalho, Outro)
  - Opção de cadastro rápido inline de novo endereço caso necessário
- Consulta e resgate de saldo de pontos e cashback com exibição segura de valores numéricos
- Pagamento com múltiplas formas simultâneas (Dinheiro, Cartão Débito/Crédito, PIX, Crediário, Convênio, Farmácia Popular, Epharma)
- Cálculo automático de troco e limite de crédito do cliente com validação numérica
- Emissão de NF-e e impressão de cupom fiscal formatado

#### 3.2.6 Pré-Vendas
- Listagem de orçamentos e pré-vendas com finalização garantida do estado de carregamento em qualquer cenário de consulta
- Criação e edição de pré-vendas com adição/remoção de produtos e notas
- Botão「Finalizar no PDV」que transfere itens e cliente diretamente para o carrinho do PDV
- Cancelamento e exclusão de orçamentos pendentes

#### 3.2.7 Cadastros
- Clientes:
  - Dados cadastrais completos (nome, CPF, telefone, e-mail, limite de crédito)
  - Gestão de múltiplos endereços por cliente: inclusão, edição e exclusão de endereços com rótulo (Casa, Trabalho, Outro, etc.) e marcação de endereço principal
  - Busca por nome, CPF e telefone com tratamento de lista vazia e paginação contínua sem travamento de carregamento
  - Exibição de saldos devedores e limites com proteção contra valores nulos
- Produtos:
  - Cadastro de itens, dados fiscais, controle especial (SNGPC), termolábeis, fracionados e Farmácia Popular
  - Busca por nome e código de barras com tratamento resiliente de contagem e estado de carregamento
  - Controle de estoque mínimo e preços de venda com formatação numérica protegida
- Fornecedores: dados cadastrais e histórico de compras
- Funcionários: dados pessoais, cargo, percentual de comissão e atribuição de perfil de acesso
- Filiais: dados cadastrais e vinculação operacional

#### 3.2.8 Vendas
- Histórico de Vendas: consulta detalhada, filtros por período e operador, garantia de término do estado de carregamento e cancelamento com justificativa
- Crediário: acompanhamento de vendas parceladas e quitação
- Vendas por Delivery: integração e acompanhamento de pedidos

#### 3.2.9 Caixa
- Abertura de Caixa: registro de fundo de troco inicial e operador responsável
- Fechamento de Caixa: conferência cega por forma de pagamento, cálculo de divergências (sobra/falta) com operações numéricas protegidas e registro de observações
- Conferência de Caixa: relatórios históricos de fechamentos e exportação de dados

#### 3.2.10 Financeiro
- Contas a Receber (Crediário): listagem de parcelas, identificação de inadimplência, quitação e emissão de carnê em PDF
- Contas a Pagar: lançamento categorizado, controle de vencimentos e relatório de fluxo de caixa
- Formatação segura de valores monetários, juros e descontos em todas as listagens financeiras

#### 3.2.11 Estoque
- Controle de Produtos: entradas, saídas, perdas e transferência entre filiais
- Controle de Validade: alertas de produtos com vencimento em 30, 60 e 90 dias
- Listagens e consultas de estoque com encerramento garantido de carregamento em filtros vazios
- Pedidos de Compra: criação, envio a fornecedores e recebimento integrado ao estoque
- Controle de Temperatura e Análise Preditiva de Demanda

#### 3.2.12 Integrações de Saúde e Fiscais
- SNGPC: credenciais, geração e transmissão de XML de entradas e saídas de controlados
- Portal da Drogaria: sincronização de pedidos e importação de XML de notas fiscais de entrada
- Epharma: consulta de elegibilidade do paciente e processamento de desconto
- Farmácia Popular: validação de CPF, venda subsidiada e relatórios de reembolso
- Notas Fiscais (SEFAZ): transmissão de NF-e, tratamento de rejeições com reenvio e geração de DANFE em PDF

#### 3.2.13 Módulos Complementares
- Fidelidade e Cashback: configuração de regras, extratos e saldos monetários/pontos com formatação numérica protegida
- Prescrições e Manipulação: registro de receitas, fórmulas magistrais e controle de produção
- Telemedicina: agendamento de consultas e emissão de prescrição integrada
- Entregas: atribuição de entregas para entregadores com tela dedicada de status e exibição do endereço de entrega selecionado no PDV
- Relatórios: relatórios consolidados e exportações em PDF/Excel

#### 3.2.14 Configurações
- Backup de Dados: botão「Baixar Backup (.json)」que exporta todos os dados cadastrais e operacionais do sistema em formato JSON para download local
- Integrações, Notificações, Balanças Eletrônicas e SEFAZ NF-e
- Gestão de Perfis de Acesso (Administrador, Gerente, Vendedor/Caixa, Farmacêutico, Entregador)

## 4. Regras de Negócio e Lógica

### 4.1 Validação e Ativação de Licença
- Na inicialização, o sistema verifica a presença da chave serial e da data de validade da licença no armazenamento local
- Sem licença válida ou com data expirada, o sistema bloqueia as telas e apresenta a tela de ativação
- A ativação envia a chave serial e o identificador do dispositivo para validação no endpoint `https://www.rdinformaticabh.online/api/validar`
- Com o retorno positivo da validação, os dados são salvos localmente e o sistema é desbloqueado
- O sistema permite operação offline contínua enquanto a data atual for menor ou igual à data de expiração gravada

### 4.2 Gestão de Endereços e Tele-entrega no PDV
- Todo cliente pode possuir múltiplos endereços cadastrados, cada um contendo logradouro, número, complemento, bairro, cidade, CEP, rótulo identificador (Casa, Trabalho, Outro) e status de endereço principal
- Ao selecionar um cliente no PDV e marcar a opção de tele-entrega, o sistema recupera automaticamente todos os endereços vinculados e define o endereço principal como padrão inicial
- O operador de caixa pode selecionar qualquer um dos outros endereços cadastrados para a entrega do pedido atual
- O pedido de entrega registrado armazena explicitamente o endereço escolhido para visualização na gestão de entregas e despacho

### 4.3 Integridade Numérica e Proteção contra Nulos
- Todas as operações de formatação e exibição de campos numéricos (valores monetários, pontos de fidelidade, cashback, limites de crédito, saldos devedores, quantidades de estoque, troco e descontos) devem possuir tratamento defensivo para valores nulos ou indefinidos, utilizando zero como valor padrão de segurança
- Cálculos de totais de venda, parcelamento e fechamento de caixa operam exclusivamente com valores numéricos normalizados

### 4.4 Controle de Carregamento e Listagens Resilientes
- Todas as operações de busca e listagem (Clientes, Produtos, Vendas, Estoque, Pré-Vendas) devem obrigatoriamente finalizar o estado de carregamento tanto em caso de sucesso quanto em falhas ou consultas com retorno vazio
- As buscas por filtros parciais (nome, CPF, telefone, código de barras) devem recalcular e tratar a contagem de registros corretamente, evitando travamentos de paginação

### 4.5 Exportação de Backup de Dados
- O módulo de configurações disponibiliza a função de exportação de backup
- Ao acionar「Baixar Backup (.json)」, o sistema compila os dados do sistema e gera um arquivo .json estruturado disponibilizado para download imediato no navegador do operador

### 4.6 Compartilhamento de Acesso para Terminais Locais
- O cabeçalho exibe permanentemente o badge「Acesso Terminais (IP)」com a URL local do servidor/aplicação
- O acionamento da cópia transfere o endereço para a área de transferência para configuração de outros terminais na mesma rede

### 4.7 Controle de Caixa e Vendas Especiais
- O operador deve obrigatoriamente abrir o caixa antes de realizar vendas no PDV
- Apenas um caixa pode estar aberto por vez por operador
- No fechamento, o operador informa os valores apurados fisicamente para cada modalidade sem visualização prévia dos totais do sistema
- A inclusão de produtos controlados exige vinculação de receita médica e gera registros para transmissão ao SNGPC

## 5. Exceções e Situações de Contorno

| Situação | Tratamento |
|----------|------------|
| Dispositivo sem licença ou licença expirada | Bloquear acesso e exibir tela de ativação de licença |
| Chave serial inválida na API de validação | Exibir mensagem de erro informativa e manter sistema bloqueado |
| Falha de conexão ao validar licença | Exibir aviso de erro de rede e permitir nova tentativa de ativação |
| Cliente selecionado na tele-entrega sem endereço cadastrado | Emitir aviso e permitir cadastro rápido do endereço diretamente no PDV |
| Cliente com endereço principal alterado | Atualizar a seleção padrão mantendo os demais endereços cadastrados |
| Busca de clientes ou produtos sem correspondência | Exibir listagem vazia, finalizar estado de carregamento e manter paginação zerada |
| Valor numérico ausente ou nulo em cálculo ou exibição | Aplicar valor padrão zero e formatar adequadamente sem travar a interface |
| Falha ao gerar arquivo de backup | Exibir notificação de erro e permitir nova tentativa de exportação |
| NF-e rejeitada pela SEFAZ | Exibir código do erro, permitir ajuste dos dados e reenvio |
| Produto controlado sem prescrição associada | Bloquear inclusão do item no carrinho do PDV |

## 6. Critérios de Aceitação

1. O sistema bloqueia o acesso e valida a chave serial na API `https://www.rdinformaticabh.online/api/validar`, liberando acesso após confirmação e salvando a validade localmente
2. O cabeçalho global exibe o badge「Acesso Terminais (IP)」com a URL local e funcionalidade de cópia para a área de transferência
3. Na tela de Clientes, o usuário cadastra, edita e exclui múltiplos endereços com rótulos (Casa, Trabalho, Outro) e define um endereço principal
4. Ao selecionar um cliente e marcar tele-entrega no PDV, os endereços do cliente são carregados automaticamente com o principal pré-selecionado, permitindo alternar entre os endereços cadastrados
5. Todos os campos numéricos e monetários (PDV, Clientes, Produtos, Vendas, Financeiro, Pontos e Cashback) são exibidos corretamente mesmo na ausência de valor cadastrado, sem interrupção de execução
6. As listagens e buscas de Clientes, Produtos, Vendas e Estoque concluem o estado de carregamento mesmo quando a consulta retornar nenhum resultado
7. Na tela de Configurações, o usuário clica em「Baixar Backup (.json)」e recebe o arquivo .json estruturado para download
8. O operador realiza abertura de caixa, venda completa no PDV com múltiplas formas de pagamento e fechamento com conferência cega
9. A venda com medicamentos controlados valida os dados da receita médica e gera registros para o SNGPC
10. A finalização da venda autorizada transmite a NF-e à SEFAZ e disponibiliza o DANFE em PDF

## 7. Funcionalidades Não Implementadas Nesta Versão

- Restauração automatizada de backup diretamente pela interface web
- Gestão hospitalar e leitos integrados
- Emissão de NFC-e com SAT Fiscal físico dedicado
- Reconhecimento facial para autenticação de operadores
- Sistema de videoconferência nativo para telemedicina