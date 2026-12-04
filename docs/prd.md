# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
FarmaGestão - Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web para gestão completa de farmácia com controle de acesso por ativação de licença de uso e compartilhamento de terminal em rede local. O sistema engloba ponto de venda (PDV), controle de estoque, integração com SNGPC, Portal da Drogaria, Epharma e Farmácia Popular, emissão de NF-e via webservice SEFAZ, gestão de pré-vendas, programa de fidelidade e cashback, gestão de fornecedores e funcionários, controle de comissões, aplicativo para entregadores, dashboard analítico, telemedicina, manipulação, abertura/fechamento de caixa, conferência de caixa, crediário e contas a pagar. Acesso protegido por chave serial com suporte a validação online e operação offline até a data de expiração.

## 2. Usuários e Cenários de Uso

### 2.1 Usuários-Alvo
- Administradores do sistema e gestores de TI da farmácia
- Gerentes de farmácia
- Farmacêuticos responsáveis
- Vendedores/Atendentes de caixa e balcão
- Entregadores
- Clientes finais (catálogo online)
- Gestores de múltiplas filiais

### 2.2 Cenários Principais
- Ativar o sistema pela primeira vez ou renovar licença expirada via chave serial e identificador de hardware
- Copiar o endereço de acesso local no cabeçalho para abrir o sistema em terminais adicionais da rede (caixa/balcão)
- Realizar vendas no PDV com múltiplas formas de pagamento e registro de produtos controlados
- Processar vendas com Farmácia Popular, Epharma e convênios
- Gerenciar crediário e tele-entrega diretamente no PDV
- Criar, gerenciar e finalizar pré-vendas (orçamentos) no PDV
- Controlar estoque, lotes e validade de medicamentos
- Transmitir movimentações de controlados ao SNGPC
- Emitir notas fiscais eletrônicas via SEFAZ, tratar rejeições e gerar DANFE em PDF
- Abrir e fechar caixa com conferência cega e relatório de diferenças
- Gerenciar contas a receber (crediário) com emissão de carnê e controle de contas a pagar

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
│   ├── Clientes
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
    ├── Integrações
    ├── Notificações
    ├── Contabilidade
    ├── Balanças Eletrônicas
    ├── SEFAZ NF-e
    └── Perfis de Acesso
```

### 3.2 Funcionalidades por Página

#### 3.2.1 Ativação de Licença (Bloqueio Inicial)
- Bloquear acesso a todas as telas do sistema caso não exista licença válida e ativa no dispositivo
- Exibir título「Ativação do Sistema - FarmaGestão」
- Exibir identificador único do dispositivo (HWID/Device ID)
- Campo de entrada para digitação da chave serial no formato `FARM-XXXX-XXXX-XXXX`
- Botão「Ativar Licença」para submissão e validação online
- Exibição de mensagens de retorno (sucesso, chave inválida, licença expirada ou erro de comunicação)
- Armazenamento local da chave e da data de validade da licença após validação bem-sucedida, liberando o acesso ao sistema

#### 3.2.2 Cabeçalho Global
- Exibição do status da licença「Sistema Ativo」
- Badge「Acesso Terminais (IP)」posicionado ao lado do status do sistema
- Exibição da URL de origem do servidor/aplicação local
- Botão de cópia rápida da URL para a área de transferência

#### 3.2.3 Login/Registro
- Login: autenticação de usuários por credenciais
- Registro: criação de conta de novos operadores vinculados à farmácia

#### 3.2.4 Dashboard Principal
- Exibição de indicadores: vendas diárias, produtos próximos ao vencimento, estoque baixo e crediários em aberto
- Gráficos de vendas, produtos mais vendidos e faturamento por filial
- Alertas operacionais e previsão de demanda

#### 3.2.5 PDV/Caixa
- Busca de produtos por código de barras, nome, categoria ou leitura de peso em balança
- Gerenciamento de itens no carrinho (alteração de quantidade, descontos unitários)
- Identificação de cliente por CPF ou código
- Consulta e resgate de saldo de pontos e cashback
- Pagamento com múltiplas formas simultâneas (Dinheiro, Cartão Débito/Crédito, PIX, Crediário, Convênio, Farmácia Popular, Epharma)
- Cálculo automático de troco
- Módulo de tele-entrega com seleção de endereços pré-cadastrados ou cadastro rápido inline
- Emissão de NF-e e impressão de cupom fiscal formatado

#### 3.2.6 Pré-Vendas
- Listagem de pré-vendas e orçamentos com filtros por status e cliente
- Criação e edição de pré-vendas com adição/remoção de produtos e notas
- Botão「Finalizar no PDV」que transfere itens diretamente para o carrinho do PDV
- Cancelamento e exclusão de orçamentos pendentes

#### 3.2.7 Cadastros
- Clientes: cadastro completo com suporte a múltiplos endereços de entrega, histórico e saldos
- Produtos: dados cadastrais, controle especial (SNGPC), termolábeis, fracionados/peso e programa Farmácia Popular
- Fornecedores: dados cadastrais e histórico de compras
- Funcionários: dados pessoais, cargo, percentual de comissão e atribuição de perfil de acesso
- Filiais: dados cadastrais e vinculação operacional

#### 3.2.8 Vendas
- Histórico de Vendas: consulta detalhada, filtros por período e operador, e cancelamento com justificativa
- Crediário: acompanhamento de vendas parceladas e quitação
- Vendas por Delivery: integração e acompanhamento de pedidos de plataformas externas

#### 3.2.9 Caixa
- Abertura de Caixa: registro de fundo de troco inicial e operador responsável
- Fechamento de Caixa: conferência cega por forma de pagamento, cálculo de divergências (sobra/falta) e registro de observações
- Conferência de Caixa: relatórios históricos de fechamentos e exportação de dados

#### 3.2.10 Financeiro
- Contas a Receber (Crediário): listagem de parcelas, identificação de inadimplência, quitação e emissão de carnê em PDF
- Contas a Pagar: lançamento categorizado, controle de vencimentos e relatório de fluxo de caixa

#### 3.2.11 Estoque
- Controle de Produtos: entradas, saídas, perdas e transferência entre filiais
- Controle de Validade: alertas de produtos com vencimento em 30, 60 e 90 dias
- Pedidos de Compra: criação, envio a fornecedores e recebimento integrado ao estoque
- Controle de Temperatura: registro periódico e alertas para produtos termolábeis
- Análise Preditiva de Demanda: sugestão de reposição com base no histórico de saídas

#### 3.2.12 Integrações de Saúde e Fiscais
- SNGPC: credenciais, geração e transmissão de XML de entradas e saídas de medicamentos controlados
- Portal da Drogaria: sincronização de pedidos e importação de XML de notas fiscais de entrada
- Epharma: consulta de elegibilidade do paciente e processamento de desconto
- Farmácia Popular: validação de CPF, venda subsidiada e relatórios de reembolso
- Notas Fiscais (SEFAZ): transmissão de NF-e, tratamento de rejeições com reenvio, histórico de tentativas e geração/impressão de DANFE em PDF

#### 3.2.13 Módulos Complementares
- Fidelidade e Cashback: configuração de regras de pontuação/devolução e consulta de extratos
- Prescrições e Manipulação: registro de receitas, fórmulas magistrais e acompanhamento de produção
- Telemedicina: agendamento de consultas e emissão de prescrição integrada
- Entregas: atribuição de entregas para entregadores com tela dedicada de status
- Relatórios: relatórios consolidados e exportações em PDF/Excel
- Configurações: gestão de perfis de acesso (Administrador, Gerente, Vendedor/Caixa, Farmacêutico, Entregador) e integrações do sistema

## 4. Regras de Negócio e Lógica

### 4.1 Validação e Ativação de Licença
- A aplicação verifica no carregamento a presença da chave serial e da data de validade da licença no armazenamento local
- Se a licença não existir ou a data atual for superior à data de expiração, o acesso ao sistema é bloqueado e a tela de ativação é exibida
- O sistema obtém o identificador único do hardware (HWID) do dispositivo ou gera um identificador persistente caso não exista
- A ativação envia a chave serial e o identificador do dispositivo para a API de validação
- Em caso de validação com sucesso, a chave e a data de validade são salvas localmente e o sistema é desbloqueado
- O sistema permite operação offline contínua enquanto a data atual for menor ou igual à data de expiração gravada

### 4.2 Compartilhamento de Acesso para Terminais Locais
- O cabeçalho exibe permanentemente o badge com a URL de origem da aplicação
- O clique no botão de cópia transfere o endereço diretamente para a área de transferência, permitindo configuração ágil em outros terminais de caixa e balcão da mesma rede

### 4.3 Controle de Caixa
- O operador deve obrigatoriamente abrir o caixa antes de realizar vendas no PDV
- Apenas um caixa pode estar aberto por vez por operador
- No fechamento, o operador informa os valores apurados fisicamente para cada modalidade de pagamento sem visualização prévia dos totais calculados pelo sistema
- O sistema calcula e registra as diferenças encontradas entre os valores esperados e informados

### 4.4 Controle de Medicamentos Especiais e SNGPC
- A inclusão de produtos controlados no PDV exige a vinculação dos dados da receita médica
- Toda movimentação de entrada ou saída de itens controlados gera registro para transmissão ao SNGPC
- Produtos com data de validade expirada são bloqueados para venda

### 4.5 Emissão Fiscal e DANFE
- A finalização de venda autorizada no PDV aciona a transmissão da NF-e para a SEFAZ
- Notas com retorno de autorização têm o DANFE em PDF gerado e disponibilizado para impressão/download
- Notas rejeitadas exibem o código e descrição da rejeição, permitindo correção dos dados e reenvio

### 4.6 Crediário e Contas a Receber
- Vendas no crediário exigem identificação de cliente cadastrado
- As parcelas geradas são registradas no módulo financeiro com datas de vencimento pré-definidas
- Parcelas vencidas são sinalizadas como inadimplentes até o registro de quitação

### 4.7 Permissões de Acesso por Perfil
- Administrador: acesso irrestrito a todas as páginas e configurações
- Gerente: acesso a vendas, estoque, cadastros, caixa e financeiro
- Vendedor/Caixa: acesso ao PDV, abertura/fechamento do próprio caixa, pré-vendas e histórico de vendas próprias
- Farmacêutico: acesso a SNGPC, controle de receitas, manipulação e medicamentos controlados
- Entregador: acesso exclusivo às rotas e entregas atribuídas

## 5. Exceções e Situações de Contorno

| Situação | Tratamento |
|----------|------------|
| Dispositivo sem licença ou licença expirada | Bloquear acesso ao sistema e exibir tela de ativação de licença |
| Chave serial inválida ou não encontrada na API | Exibir mensagem de erro informativa na tela de ativação e manter sistema bloqueado |
| Falha de conexão durante tentativa de ativação de licença | Exibir aviso de erro de rede e permitir nova tentativa de envio |
| Falha ao copiar IP dos terminais | Notificar usuário e permitir seleção manual do texto da URL |
| Tentativa de venda com caixa fechado | Bloquear operação no PDV e redirecionar para a tela de abertura de caixa |
| Produto controlado sem prescrição associada | Bloquear inclusão do item no carrinho do PDV |
| Produto vencido selecionado no PDV | Bloquear adição do produto e emitir alerta visual |
| NF-e rejeitada pela SEFAZ | Exibir código do erro, permitir ajuste dos dados fiscais e botão para reenvio |
| Falha de comunicação com webservice SNGPC | Gravar registros localmente e permitir retransmissão posterior |
| Estoque insuficiente para o item vendido | Emitir alerta e bloquear finalização até ajuste |
| Venda a crediário para cliente não cadastrado | Exigir identificação e cadastro prévio do cliente |

## 6. Critérios de Aceitação

1. O sistema bloqueia o acesso e exibe a tela de ativação quando executado sem licença ativa no armazenamento local
2. O usuário visualiza o identificador único do dispositivo (HWID) e insere o serial no formato `FARM-XXXX-XXXX-XXXX`
3. Ao submeter a chave válida, a API confirma a ativação, os dados de expiração são gravados localmente e o acesso às telas do sistema é liberado
4. O usuário com licença válida reinicia ou utiliza o sistema offline e mantém o acesso regular enquanto a data atual for inferior à expiração
5. O cabeçalho superior exibe o badge「Acesso Terminais (IP)」com a URL local e ação de cópia funcionando corretamente
6. O operador abre o caixa com fundo inicial e realiza venda completa no PDV com múltiplas formas de pagamento
7. A venda com produtos controlados valida os dados da receita e gera registros para transmissão ao SNGPC
8. A finalização da venda autorizada transmite a NF-e à SEFAZ e disponibiliza o DANFE em PDF para impressão
9. O operador fecha o caixa informando a contagem física e o sistema gera o relatório comparativo de conferência com eventuais sobras ou faltas
10. O usuário cria uma pré-venda, clica em「Finalizar no PDV」e os itens são carregados no carrinho do caixa para pagamento

## 7. Funcionalidades Não Implementadas Nesta Versão

- Gestão hospitalar e leitos integrados
- Emissão de NFC-e com SAT Fiscal físico dedicado
- Reconhecimento facial para autenticação de operadores
- Sistema de videoconferência nativo para telemedicina
- Personalização avançada de temas por operador