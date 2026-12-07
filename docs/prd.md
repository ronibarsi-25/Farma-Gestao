# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
FarmaGestão - Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web para gestão completa de farmácia com controle de acesso por ativação de licença de uso via API e compartilhamento de terminal em rede local. O sistema engloba ponto de venda (PDV) com suporte a tele-entrega e múltiplos endereços por cliente, controle de estoque, integração com SNGPC, Portal da Drogaria, Epharma e Farmácia Popular, emissão de NF-e via webservice SEFAZ, gestão de pré-vendas, programa de fidelidade e cashback, gestão de fornecedores e funcionários, controle de comissões, aplicativo para entregadores, central de manutenção de dados com reparo automático de tabelas e backup/restauração em JSON, proteção global contra falhas de renderização, dashboard analítico, telemedicina, manipulação, abertura/fechamento de caixa, conferência de caixa, crediário e contas a pagar. Acesso protegido por chave serial com validação online e operação offline até a data de expiração.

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
- Executar diagnóstico e reparo automático de tabelas na tela de configurações para sanear registros corrompidos e valores nulos
- Realizar exportação e restauração completa de backup do banco de dados em formato .json
- Recuperar a navegação por meio de tela amigável de erro com disparo direto do reparador de dados em falhas inesperadas
- Realizar vendas no PDV com seleção de tele-entrega, vinculando e selecionando entre os múltiplos endereços cadastrados do cliente
- Processar vendas com Farmácia Popular, Epharma, convênios e crediário
- Controlar estoque, lotes e validade de medicamentos, transmitindo movimentações de controlados ao SNGPC
- Emitir notas fiscais eletrônicas via SEFAZ e gerar DANFE em PDF
- Abrir e fechar caixa com conferência cega e relatório de diferenças

## 3. Estrutura de Páginas e Funcionalidades

### 3.1 Estrutura de Páginas

```
├── Ativação de Licença (Bloqueio Inicial)
├── Cabeçalho Global (com Badge Acesso Terminais IP)
├── Tela de Recuperação Global (Tratamento Amigável de Falhas)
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
    ├── Manutenção e Reparo de Dados
    │   ├── Reparador de Tabelas e Diagnóstico
    │   ├── Limpeza de Cache Local
    │   └── Backup e Restauração (.json)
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

#### 3.2.3 Tela de Recuperação Global (Tratamento Amigável de Falhas)
- Captura global de erros inesperados de renderização em toda a aplicação
- Exibição de mensagem amigável informando a ocorrência de instabilidade
- Botão「Reparar Dados Agora」para executar a rotina de saneamento do banco e recarregar a interface
- Botão「Voltar ao Início」para redirecionamento seguro à tela principal

#### 3.2.4 Login/Registro
- Login: autenticação de operadores por credenciais de acesso
- Registro: criação de conta de novos operadores vinculados à farmácia

#### 3.2.5 Dashboard Principal
- Exibição de indicadores com tratamento defensivo de valores: vendas diárias, produtos próximos ao vencimento, estoque baixo e crediários em aberto
- Gráficos de vendas, produtos mais vendidos e faturamento por filial
- Alertas operacionais e previsão de demanda

#### 3.2.6 PDV/Caixa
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

#### 3.2.7 Pré-Vendas
- Listagem de orçamentos e pré-vendas com finalização garantida do estado de carregamento em qualquer cenário de consulta
- Criação e edição de pré-vendas com adição/remoção de produtos e notas
- Botão「Finalizar no PDV」que transfere itens e cliente diretamente para o carrinho do PDV
- Cancelamento e exclusão de orçamentos pendentes

#### 3.2.8 Cadastros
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

#### 3.2.9 Vendas
- Histórico de Vendas: consulta detalhada, filtros por período e operador, garantia de término do estado de carregamento e cancelamento com justificativa
- Crediário: acompanhamento de vendas parceladas e quitação
- Vendas por Delivery: integração e acompanhamento de pedidos

#### 3.2.10 Caixa
- Abertura de Caixa: registro de fundo de troco inicial e operador responsável
- Fechamento de Caixa: conferência cega por forma de pagamento, cálculo de divergências (sobra/falta) com operações numéricas protegidas e registro de observações
- Conferência de Caixa: relatórios históricos de fechamentos e exportação de dados

#### 3.2.11 Financeiro
- Contas a Receber (Crediário): listagem de parcelas, identificação de inadimplência, quitação e emissão de carnê em PDF
- Contas a Pagar: lançamento categorizado, controle de vencimentos e relatório de fluxo de caixa
- Formatação segura de valores monetários, juros e descontos em todas as listagens financeiras

#### 3.2.12 Estoque
- Controle de Produtos: entradas, saídas, perdas e transferência entre filiais
- Controle de Validade: alertas de produtos com vencimento em 30, 60 e 90 dias
- Listagens e consultas de estoque com encerramento garantido de carregamento em filtros vazios
- Pedidos de Compra: criação, envio a fornecedores e recebimento integrado ao estoque
- Controle de Temperatura e Análise Preditiva de Demanda

#### 3.2.13 Integrações de Saúde e Fiscais
- SNGPC: credenciais, geração e transmissão de XML de entradas e saídas de controlados
- Portal da Drogaria: sincronização de pedidos e importação de XML de notas fiscais de entrada
- Epharma: consulta de elegibilidade do paciente e processamento de desconto
- Farmácia Popular: validação de CPF, venda subsidiada e relatórios de reembolso
- Notas Fiscais (SEFAZ): transmissão de NF-e, tratamento de rejeições com reenvio e geração de DANFE em PDF

#### 3.2.14 Módulos Complementares
- Fidelidade e Cashback: configuração de regras, extratos e saldos monetários/pontos com formatação numérica protegida
- Prescrições e Manipulação: registro de receitas, fórmulas magistrais e controle de produção
- Telemedicina: agendamento de consultas e emissão de prescrição integrada
- Entregas: atribuição de entregas para entregadores com tela dedicada de status e exibição do endereço de entrega selecionado no PDV
- Relatórios: relatórios consolidados e exportações em PDF/Excel

#### 3.2.15 Configurações e Manutenção de Dados
- Seção「Manutenção e Reparo」com card「Reparador de Tabelas e Diagnóstico」:
  - Botão「Verificar e Reparar Banco de Dados」que executa varredura e saneamento de inconsistências
  - Barra de progresso visual exibindo a evolução da verificação por tabela
  - Relatório detalhado discriminando a quantidade de registros corrigidos nas tabelas: Clientes, Produtos, Vendas, Pré-Vendas, Caixa, Estoque e Usuários
  - Resumo de conclusão com contagem consolidada de normalizações
  - Botão「Limpar Cache Local e Recarregar」para redefinir o armazenamento temporário local sem perda de registros persistidos
  - Botão「Exportar Backup Completo (.json)」para download imediato do arquivo JSON estruturado
  - Botão「Restaurar Backup (.json)」com seletor de arquivo local e confirmação para carregamento de dados no sistema
- Integrações, Notificações, Balanças Eletrônicas e SEFAZ NF-e
- Gestão de Perfis de Acesso (Administrador, Gerente, Vendedor/Caixa, Farmacêutico, Entregador)

## 4. Regras de Negócio e Lógica

### 4.1 Validação e Ativação de Licença
- Na inicialização, o sistema verifica a presença da chave serial e da data de validade da licença no armazenamento local
- Sem licença válida ou com data expirada, o sistema bloqueia as telas e apresenta a tela de ativação
- A ativação envia a chave serial e o identificador do dispositivo para validação no endpoint `https://www.rdinformaticabh.online/api/validar`
- Com o retorno positivo da validação, os dados são salvos localmente e o sistema é desbloqueado
- O sistema permite operação offline contínua enquanto a data atual for menor ou igual à data de expiração gravada

### 4.2 Saneamento e Reparo de Dados Automático
- A rotina de reparo percorre sequencialmente as tabelas Clientes, Produtos, Vendas, Pré-Vendas, Caixa, Estoque e Usuários
- Tratamento de campos numéricos:
  - Em Clientes: `loyalty_points`, `cashback_balance`, `credit_limit`, `current_debt`, `total_spent`, `discount_percent` com valor nulo, indefinido, NaN ou string vazia são substituídos por 0
  - Em Produtos: `price`, `cost_price`, `stock_quantity`, `min_stock` com valor nulo, indefinido, NaN ou string vazia são substituídos por 0
  - Em Vendas: `total`, `subtotal`, `discount` com valor nulo, indefinido, NaN ou string vazia são substituídos por 0
- Tratamento de status e metadados:
  - Campos de status nulos ou vazios são preenchidos com o valor padrão ativo (`active`)
  - Indicadores booleanos nulos (como `is_active`) são ajustados para `true`
  - Campos de data de criação nulos (`created_at`) são preenchidos com a data e hora do momento do reparo
- Tratamento de integridade e identificadores:
  - Registros sem chave identificadora (`id`) ou duplicados recebem novos identificadores únicos (UUID)
- Ao término da execução, o sistema exibe o resumo com o total de registros ajustados por entidade

### 4.3 Backup e Restauração de Dados
- A exportação compila todos os registros das entidades do sistema em arquivo .json formatado para download
- A restauração valida a estrutura do arquivo .json fornecido pelo usuário e atualiza a base de dados do sistema, notificando o resultado da operação

### 4.4 Tratamento Global de Exceções
- Falhas imprevistas em qualquer componente da aplicação acionam a tela amigável de recuperação em vez de interromper o funcionamento com tela em branco
- A tela de recuperação permite disparar a rotina de reparo imediato dos dados antes de retornar ao fluxo normal de uso

### 4.5 Gestão de Endereços e Tele-entrega no PDV
- Todo cliente pode possuir múltiplos endereços cadastrados, cada um contendo logradouro, número, complemento, bairro, cidade, CEP, rótulo identificador (Casa, Trabalho, Outro) e status de endereço principal
- Ao selecionar um cliente no PDV e marcar a opção de tele-entrega, o sistema recupera automaticamente todos os endereços vinculados e define o endereço principal como padrão inicial
- O operador de caixa pode selecionar qualquer um dos outros endereços cadastrados para a entrega do pedido atual
- O pedido de entrega registrado armazena explicitamente o endereço escolhido para visualização na gestão de entregas e despacho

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
| Erro inesperado de execução em tela | Exibir tela amigável de erro com opções de reparo automático de dados e retorno à tela inicial |
| Registro com valores numéricos nulos ou corrompidos | Saneador atribui valor 0 e registra no relatório de reparo |
| Registro sem identificador único (`id`) | Saneador gera UUID válido para o registro |
| Arquivo de restauração .json inválido ou corrompido | Notificar formato incorreto e impedir a sobreposição de dados |
| Cliente selecionado na tele-entrega sem endereço cadastrado | Emitir aviso e permitir cadastro rápido do endereço diretamente no PDV |
| Busca de clientes ou produtos sem correspondência | Exibir listagem vazia, finalizar estado de carregamento e manter paginação zerada |
| NF-e rejeitada pela SEFAZ | Exibir código do erro, permitir ajuste dos dados e reenvio |
| Produto controlado sem prescrição associada | Bloquear inclusão do item no carrinho do PDV |

## 6. Critérios de Aceitação

1. O sistema bloqueia o acesso e valida a chave serial na API `https://www.rdinformaticabh.online/api/validar`, liberando acesso após confirmação e salvando a validade localmente
2. Na aba de Manutenção e Reparo, o usuário clica em「Verificar e Reparar Banco de Dados」, visualiza a barra de progresso e recebe o relatório detalhado com a quantidade de correções efetuadas nas tabelas (Clientes, Produtos, Vendas, Pré-Vendas, Caixa, Estoque e Usuários)
3. Campos numéricos nulos, NaN ou indefinidos de Clientes, Produtos e Vendas são convertidos para 0 e registros sem ID recebem novos identificadores durante a rotina de saneamento
4. O usuário clica em「Limpar Cache Local e Recarregar」e o sistema redefine os dados temporários recarregando a página sem apagar os dados gravados
5. O usuário exporta o backup completo em arquivo .json e restaura a base a partir de um arquivo .json selecionado
6. Em caso de erro não tratado em tela, a aplicação apresenta a tela amigável de recuperação com botões「Reparar Dados Agora」e「Voltar ao Início」
7. Ao selecionar um cliente e marcar tele-entrega no PDV, os múltiplos endereços cadastrados são carregados com o principal selecionado, permitindo a troca para outro endereço do cliente
8. O cabeçalho global exibe o badge「Acesso Terminais (IP)」com a URL local e funcionalidade de cópia para a área de transferência
9. O operador realiza abertura de caixa, venda completa no PDV com múltiplas formas de pagamento e fechamento com conferência cega
10. A finalização da venda de produtos controlados valida os dados da receita e gera registros para transmissão ao SNGPC e emissão de NF-e

## 7. Funcionalidades Não Implementadas Nesta Versão

- Gestão hospitalar e leitos integrados
- Emissão de NFC-e com SAT Fiscal físico dedicado
- Reconhecimento facial para autenticação de operadores
- Sistema de videoconferência nativo para telemedicina