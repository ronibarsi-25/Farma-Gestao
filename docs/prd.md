# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web responsiva para gestão completa de farmácia, incluindo ponto de venda aprimorado, controle de estoque, integração completa com SNGPC, Portal da Drogaria, Epharma e Farmácia Popular, emissão de notas fiscais eletrônicas via webservice SEFAZ, gestão de pré-vendas, programa de fidelidade, gestão de fornecedores, controle de comissões, aplicativo para entregadores, dashboard analítico, integração com delivery de terceiros, módulo de marketing, controle de múltiplas filiais, gestão de receituário de manipulação, telemedicina, programa de cashback, venda online, agendamento de retirada, controle de temperatura, logística reversa, treinamento de funcionários, chatbot, análise preditiva, integração com balanças eletrônicas, sistema de permissões por perfil de usuário, abertura e fechamento de caixa, relatório de conferência de caixa, crediário (contas a receber) e contas a pagar. Backend implementado com Supabase (autenticação, banco de dados, storage, edge functions, RLS). Interface em português.

## 2. Usuários e Cenários de Uso

### 2.1 Usuários-Alvo
- Administradores do sistema
- Gerentes de farmácia
- Farmacêuticos responsáveis
- Vendedores/Atendentes de caixa
- Entregadores
- Clientes finais (catálogo online)
- Gestores de múltiplas filiais

### 2.2 Cenários Principais
- Realizar vendas no PDV com múltiplas formas de pagamento e registro de produtos controlados
- Processar vendas com Farmácia Popular, Epharma e convênios
- Gerenciar crediário e tele-entrega diretamente no PDV com endereço pré-preenchido do cliente
- Criar e gerenciar pré-vendas (orçamentos) e finalizá-las no PDV
- Gerenciar estoque e validade de medicamentos
- Enviar dados completos ao SNGPC (entradas e saídas de controlados)
- Integrar pedidos de compra com Portal da Drogaria
- Emitir notas fiscais eletrônicas via webservice SEFAZ (homologação e produção)
- Tratar rejeições de NF-e, corrigir dados e reenviar
- Gerar DANFE em PDF após autorização da NF-e
- Acompanhar programa de fidelidade e cashback
- Gerenciar pedidos de compra
- Calcular comissões de vendedores
- Rastrear entregas
- Analisar desempenho do negócio
- Integrar vendas com plataformas de delivery
- Criar e gerenciar campanhas promocionais
- Sincronizar dados contábeis
- Controlar operações de múltiplas filiais
- Gerenciar receituário de manipulação
- Realizar consultas por telemedicina
- Permitir compras online por clientes
- Agendar retirada de medicamentos
- Monitorar temperatura de produtos termolábeis
- Gerenciar logística reversa
- Treinar funcionários
- Atender clientes via chatbot
- Prever demanda de produtos
- Pesar produtos em balanças eletrônicas
- Controlar acesso ao sistema por perfil de usuário
- Acessar sistema em dispositivos móveis e tablets
- Abrir e fechar caixa com conferência de valores por forma de pagamento
- Gerenciar contas a receber (crediário) com controle de inadimplência e emissão de carnê
- Lançar e controlar contas a pagar com fluxo de caixa

## 3. Estrutura de Páginas e Funcionalidades

### 3.1 Estrutura de Páginas

```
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

#### 3.2.1 Login/Registro
- Login: usuário insere credenciais para acessar o sistema
- Registro: novo usuário cria conta com dados básicos
- Autenticação gerenciada pelo Supabase

#### 3.2.2 Dashboard Principal
- Exibir indicadores de desempenho: vendas do dia, produtos próximos ao vencimento, estoque baixo, vendas a crediário em aberto
- Gráficos de vendas por período, produtos mais vendidos, desempenho por vendedor
- Indicadores consolidados de múltiplas filiais
- Alertas de temperatura fora do padrão
- Previsão de demanda para próximos períodos
- Acesso rápido às funcionalidades principais
- Exibir apenas indicadores e acessos permitidos para o perfil do usuário logado

#### 3.2.3 PDV/Caixa
- Layout responsivo para tablet e desktop
- Buscar produtos por código de barras, nome ou categoria
- Integração com balança eletrônica para produtos vendidos por peso
- Adicionar produtos ao carrinho de venda
- Editar quantidade e aplicar desconto por item no carrinho
- Identificar cliente por CPF, nome ou cartão fidelidade
- Exibir saldo de pontos de fidelidade e cashback disponível do cliente
- Selecionar múltiplas formas de pagamento simultâneas: Dinheiro, Cartão de Débito, Cartão de Crédito (parcelado), PIX, Crediário, Convênio, Farmácia Popular, Epharma, Cashback/Pontos
- Integração com sistemas de pagamento online para cartão e PIX
- Calcular troco automaticamente para pagamento em dinheiro
- Crediário no PDV: selecionar cliente, definir número de parcelas e datas de vencimento
- Tele-entrega no PDV:
  - Opção de entrega em domicílio
  - Se cliente identificado, exibir automaticamente endereço cadastrado do cliente (se existir)
  - Permitir selecionar endereço cadastrado com um clique
  - Permitir digitar novo endereço manualmente
  - Botão「Novo cadastro de endereço」que abre formulário inline para cadastrar novo endereço (rua, número, complemento, bairro, cidade, CEP) e salvar no cadastro do cliente
  - Campo de endereço de entrega pré-preenchido com endereço do cliente quando disponível
  - Agendar entregador após confirmar endereço
- Registrar prescrição médica quando aplicável
- Verificar se produto é controlado e exigir dados adicionais
- Processar venda com Farmácia Popular: validar CPF e elegibilidade do paciente
- Processar venda com Epharma: consultar cobertura e elegibilidade do paciente
- Finalizar venda e emitir NF-e via webservice SEFAZ
- Enviar dados de produtos controlados ao SNGPC
- Exibir modal com cupom fiscal formatado contendo: dados da farmácia, itens vendidos com quantidades e valores, forma de pagamento, total, troco, dados do cliente se identificado, número da venda, data e hora
- Botão de imprimir cupom fiscal usando window.print() com CSS @media print para ocultar elementos da tela

#### 3.2.4 Pré-Vendas
- Listar todas as pré-vendas criadas (orçamentos/pedidos)
- Exibir informações de cada pré-venda: lista de produtos, cliente (opcional), observações, status (em aberto, finalizada, cancelada), data de criação
- Criar nova pré-venda:
  - Buscar produtos por código de barras, nome ou categoria
  - Ao clicar em produto nos resultados da busca, adicionar produto ao carrinho da pré-venda
  - Exibir carrinho com produtos adicionados, quantidades e valores
  - Identificar cliente (opcional)
  - Inserir observações
  - Salvar pré-venda
- Editar pré-venda existente:
  - Modificar produtos no carrinho (adicionar, remover, alterar quantidade)
  - Modificar cliente ou observações
  - Salvar alterações
- Deletar/Cancelar pré-venda
- Botão「Finalizar no PDV」que carrega os itens da pré-venda diretamente no carrinho do PDV
- Filtrar pré-vendas por status, cliente ou período

#### 3.2.5 Cadastros - Clientes
- Cadastrar novo cliente: nome, CPF, telefone, e-mail, endereço
- Cadastrar múltiplos endereços para o cliente
- Editar dados de cliente existente
- Consultar histórico de compras do cliente
- Visualizar saldo de pontos de fidelidade
- Visualizar saldo de cashback
- Visualizar crediário do cliente

#### 3.2.6 Cadastros - Produtos
- Cadastrar novo produto: nome, código de barras, categoria, preço, estoque mínimo, fornecedor, data de validade
- Marcar produto como medicamento controlado
- Marcar produto como termolábil e definir faixa de temperatura ideal
- Marcar produto como vendido por peso
- Marcar produto como coberto pela Farmácia Popular
- Editar dados de produto
- Consultar estoque atual
- Visualizar histórico de movimentações

#### 3.2.7 Cadastros - Fornecedores
- Cadastrar fornecedor: nome, CNPJ, telefone, e-mail, endereço
- Editar dados de fornecedor
- Consultar histórico de pedidos

#### 3.2.8 Cadastros - Funcionários
- Cadastrar funcionário: nome, CPF, cargo, data de admissão, comissão percentual, filial, perfil de acesso
- Editar dados de funcionário
- Atribuir perfil de acesso ao funcionário
- Consultar histórico de vendas e comissões
- Atribuir módulos de treinamento

#### 3.2.9 Cadastros - Filiais
- Cadastrar filial: nome, CNPJ, endereço, telefone, responsável
- Editar dados de filial
- Visualizar indicadores de desempenho por filial

#### 3.2.10 Vendas - Nova Venda
- Mesmas funcionalidades do PDV/Caixa

#### 3.2.11 Vendas - Histórico de Vendas
- Listar todas as vendas realizadas
- Filtrar por período, vendedor, cliente, forma de pagamento, filial
- Visualizar detalhes de venda específica
- Cancelar venda (com justificativa)
- Vendedor/Caixa visualiza apenas suas próprias vendas

#### 3.2.12 Vendas - Crediário
- Listar vendas a crediário em aberto
- Registrar pagamento de parcela
- Visualizar histórico de pagamentos
- Enviar notificação de cobrança por SMS ou e-mail

#### 3.2.13 Vendas - Vendas por Delivery
- Listar vendas realizadas via iFood, Rappi e outras plataformas
- Sincronizar pedidos automaticamente das plataformas
- Atualizar status do pedido nas plataformas
- Visualizar comissões cobradas pelas plataformas

#### 3.2.14 Caixa - Abertura de Caixa
- Operador registra abertura do caixa informando valor inicial em dinheiro (fundo de caixa)
- Sistema registra data, hora e operador responsável pela abertura
- Apenas um caixa pode estar aberto por vez por operador/filial
- Caixa aberto habilita operações de venda no PDV

#### 3.2.15 Caixa - Fechamento de Caixa
- Operador inicia fechamento do caixa ao final do expediente
- Sistema exibe resumo de todas as movimentações do dia agrupadas por forma de pagamento: Dinheiro, Cartão de Crédito, Cartão de Débito, PIX, Convênio, Cashback/Pontos
- Para cada forma de pagamento, sistema exibe valor esperado (calculado pelo sistema com base nas vendas registradas)
- Operador informa valor contado/conferido para cada forma de pagamento
- Sistema calcula diferença (sobra ou falta) por forma de pagamento e no total
- Operador confirma fechamento registrando observações se necessário
- Sistema registra data, hora e operador responsável pelo fechamento
- Após fechamento, caixa fica bloqueado para novas vendas até próxima abertura

#### 3.2.16 Caixa - Conferência de Caixa
- Relatório detalhado do caixa separado por forma de pagamento: Dinheiro, Cartão de Crédito, Cartão de Débito, PIX, Convênio, Cashback/Pontos
- Para cada forma de pagamento: total esperado (sistema), total informado (operador), diferença (sobra/falta)
- Total geral esperado vs. total geral informado e diferença consolidada
- Histórico de caixas anteriores com filtro por período, operador e filial
- Visualizar detalhes de caixa específico do histórico
- Exportar relatório de conferência em PDF ou Excel

#### 3.2.17 Financeiro - Contas a Receber (Crediário)
- Listar todas as parcelas de crediário: cliente, valor, data de vencimento, status (em aberto, pago, vencido)
- Filtrar por cliente, período de vencimento, status (em aberto, pago, vencido/inadimplente)
- Registrar recebimento de parcela: informar valor recebido, data e forma de pagamento
- Controle de inadimplência: listar parcelas vencidas e não pagas com destaque visual
- Enviar notificação de cobrança por SMS ou e-mail para parcelas próximas ao vencimento ou vencidas
- Emitir carnê simples em PDF com todas as parcelas do cliente
- Visualizar histórico de pagamentos por cliente
- Relatório de contas a receber por período com totais por status

#### 3.2.18 Financeiro - Contas a Pagar
- Lançar nova conta a pagar: descrição, fornecedor/credor, categoria (fornecedor, aluguel, energia, salário, outros), valor, data de vencimento, filial
- Listar todas as contas a pagar com filtro por período de vencimento, categoria, status (em aberto, pago, vencido) e filial
- Registrar pagamento de conta: informar data de pagamento e valor pago
- Controle de contas vencidas e não pagas com destaque visual
- Relatório de fluxo de caixa: entradas (recebimentos de crediário e vendas) vs. saídas (contas pagas) por período
- Exportar relatório de contas a pagar em PDF ou Excel

#### 3.2.19 Estoque - Controle de Produtos
- Listar todos os produtos em estoque
- Filtrar por categoria, fornecedor, estoque baixo, filial
- Registrar entrada de produtos
- Registrar saída de produtos (quebra, vencimento, devolução)
- Ajustar estoque manualmente
- Transferir produtos entre filiais

#### 3.2.20 Estoque - Controle de Validade
- Listar produtos próximos ao vencimento (30, 60, 90 dias)
- Marcar produto como vencido
- Registrar descarte de produto vencido
- Enviar alerta automático quando produto estiver próximo ao vencimento

#### 3.2.21 Estoque - Pedidos de Compra
- Criar novo pedido de compra: selecionar fornecedor e produtos
- Enviar pedido ao fornecedor por e-mail
- Registrar recebimento de pedido
- Dar entrada automática no estoque ao receber pedido
- Consultar histórico de pedidos

#### 3.2.22 Estoque - Controle de Temperatura
- Registrar leituras de temperatura de ambientes de armazenamento
- Visualizar histórico de temperaturas
- Receber alertas quando temperatura sair da faixa ideal
- Gerar relatório de conformidade de temperatura

#### 3.2.23 Estoque - Análise Preditiva de Demanda
- Visualizar previsão de demanda para produtos com base em histórico de vendas
- Sugerir quantidade ideal de compra
- Identificar produtos com risco de ruptura

#### 3.2.24 SNGPC - Configuração de Credenciais
- Cadastrar credenciais de acesso ao SNGPC: usuário, senha, certificado digital
- Testar conexão com SNGPC

#### 3.2.25 SNGPC - Envio de Entradas
- Enviar dados de entradas de produtos controlados ao SNGPC
- Visualizar XML gerado para cada envio
- Reenviar dados em caso de falha

#### 3.2.26 SNGPC - Envio de Saídas
- Enviar dados de saídas (vendas) de produtos controlados ao SNGPC
- Visualizar XML gerado para cada envio
- Reenviar dados em caso de falha

#### 3.2.27 SNGPC - Histórico de Envios
- Listar todos os envios realizados ao SNGPC
- Filtrar por data início e data fim
- Filtrar por tipo (entrada/saída)
- Filtrar por status (pendente, enviado, erro)
- Botão para limpar filtros
- Visualizar detalhes de envio específico

#### 3.2.28 SNGPC - Visualização de XML
- Visualizar XML gerado para envio ao SNGPC
- Baixar XML

#### 3.2.29 Portal da Drogaria - Sincronização de Pedidos
- Sincronizar pedidos de compra com Portal da Drogaria
- Importar pedidos automaticamente
- Atualizar status de pedidos

#### 3.2.30 Portal da Drogaria - Consulta de Preços
- Consultar preços e disponibilidade de produtos em fornecedores
- Comparar preços entre fornecedores

#### 3.2.31 Portal da Drogaria - Importação de NF de Entrada
- Importar notas fiscais de entrada de fornecedores
- Dar entrada automática no estoque com base na NF importada

#### 3.2.32 Epharma - Consulta de Elegibilidade
- Consultar cobertura e elegibilidade do paciente para desconto Epharma
- Visualizar medicamentos cobertos

#### 3.2.33 Epharma - Processamento de Vendas
- Processar venda com desconto Epharma
- Enviar receita digital e autorização à Epharma
- Registrar venda com desconto aplicado

#### 3.2.34 Farmácia Popular - Validação de Elegibilidade
- Validar CPF do paciente para elegibilidade no programa Farmácia Popular
- Consultar medicamentos cobertos pelo programa

#### 3.2.35 Farmácia Popular - Processamento de Vendas
- Processar venda subsidiada pelo programa Farmácia Popular
- Registrar venda com subsídio aplicado

#### 3.2.36 Farmácia Popular - Relatórios de Reembolso
- Gerar relatórios de vendas subsidiadas para reembolso ao governo
- Exportar relatórios em formato exigido pelo programa

#### 3.2.37 Notas Fiscais - Emissão NF-e
- Emitir nota fiscal eletrônica via webservice SEFAZ (ambiente de homologação ou produção)
- Edge Function chama webservice SEFAZ para transmissão
- Receber retorno de status da SEFAZ: autorizada (100), processamento (150), rejeitada (225, 539, etc.), denegada (302), cancelada
- Armazenar XML autorizado no Supabase Storage
- Gerar DANFE em PDF automaticamente após autorização (código 100 ou 150)
- DANFE contém: dados do emitente, dados do destinatário, chave de acesso (código de barras), número da NF-e, série, data de emissão, natureza da operação, lista de produtos com quantidades/valores, totais, forma de pagamento, protocolo de autorização SEFAZ
- Botão「Imprimir DANFE」disponível para notas autorizadas
- Botão「Baixar DANFE PDF」disponível para notas autorizadas
- Enviar nota por e-mail ao cliente

#### 3.2.38 Notas Fiscais - Histórico de Notas
- Listar todas as notas emitidas
- Filtrar por período, cliente, status (autorizada, rejeitada, cancelada, denegada, processamento), filial
- Visualizar detalhes da nota
- Exibir código de erro e descrição do erro SEFAZ para notas rejeitadas (ex: 539 - Rejeição: CNPJ do emitente inválido)
- Botão「Reenviar」disponível para notas com status rejeitado
- Permitir correção de dados e reenvio de nota rejeitada
- Visualizar histórico de tentativas de envio com timestamps
- Botão「Imprimir DANFE」disponível para notas autorizadas
- Botão「Baixar DANFE PDF」disponível para notas autorizadas
- Baixar XML
- Cancelar nota fiscal

#### 3.2.39 Programa de Fidelidade - Gestão de Pontos
- Visualizar saldo de pontos de cada cliente
- Registrar resgate de pontos
- Consultar histórico de acúmulo e resgate

#### 3.2.40 Programa de Fidelidade - Regras do Programa
- Definir regra de acúmulo: valor em reais para 1 ponto
- Definir regra de resgate: pontos necessários para desconto
- Ativar/desativar programa

#### 3.2.41 Programa de Cashback - Gestão de Cashback
- Visualizar saldo de cashback de cada cliente
- Registrar uso de cashback em compra
- Consultar histórico de acúmulo e uso

#### 3.2.42 Programa de Cashback - Regras de Cashback
- Definir percentual de cashback sobre valor da compra
- Definir validade do cashback
- Ativar/desativar programa

#### 3.2.43 Prescrições Médicas - Registro de Prescrições
- Registrar prescrição digital: médico, CRM, paciente, medicamentos prescritos
- Fazer upload de imagem da prescrição (Supabase Storage)
- Vincular prescrição à venda

#### 3.2.44 Prescrições Médicas - Consulta de Prescrições
- Listar prescrições registradas
- Filtrar por paciente, médico, período
- Visualizar detalhes e imagem da prescrição

#### 3.2.45 Receituário de Manipulação - Cadastro de Fórmulas
- Cadastrar fórmula de manipulação: nome, componentes, quantidades, modo de preparo
- Editar fórmula existente
- Consultar histórico de uso da fórmula

#### 3.2.46 Receituário de Manipulação - Pedidos de Manipulação
- Registrar pedido de manipulação: cliente, fórmula, quantidade, prazo de entrega
- Vincular prescrição médica ao pedido
- Consultar status do pedido

#### 3.2.47 Receituário de Manipulação - Controle de Produção
- Listar pedidos em produção
- Marcar etapas de produção como concluídas
- Registrar conclusão do pedido
- Notificar cliente quando pedido estiver pronto

#### 3.2.48 Telemedicina - Agendamento de Consultas
- Cliente agenda consulta por telemedicina: data, horário, especialidade
- Integração com sistemas de telemedicina
- Enviar link de acesso à consulta por e-mail ou SMS

#### 3.2.49 Telemedicina - Histórico de Consultas
- Listar consultas realizadas
- Visualizar prescrições geradas nas consultas
- Vincular prescrição à venda de medicamentos

#### 3.2.50 Convênios - Cadastro de Planos
- Cadastrar plano de saúde: nome, CNPJ, telefone, percentual de cobertura
- Editar dados de plano

#### 3.2.51 Convênios - Vendas por Convênio
- Registrar venda com pagamento por convênio
- Gerar arquivo de cobrança para envio ao convênio
- Consultar vendas pendentes de reembolso
- Registrar recebimento do convênio

#### 3.2.52 Comissões - Cálculo de Comissões
- Calcular comissões de vendedores com base no percentual cadastrado
- Visualizar comissões por vendedor e período

#### 3.2.53 Comissões - Relatórios de Comissões
- Gerar relatório de comissões por vendedor
- Exportar relatório em PDF ou Excel

#### 3.2.54 Controle de Ponto - Registro de Ponto
- Funcionário registra entrada e saída
- Visualizar registros do dia

#### 3.2.55 Controle de Ponto - Relatórios de Frequência
- Gerar relatório de frequência por funcionário e período
- Exportar relatório em PDF ou Excel

#### 3.2.56 Entregas - Gestão de Entregas
- Listar vendas com entrega pendente
- Atribuir entrega a entregador
- Entregador acessa aplicativo móvel para visualizar entregas atribuídas
- Entregador marca entrega como concluída no aplicativo
- Cliente recebe notificação por SMS ou e-mail quando entrega for concluída
- Entregador visualiza apenas entregas atribuídas a ele

#### 3.2.57 Marketing - Campanhas Promocionais
- Criar campanha promocional: nome, período, desconto, produtos participantes
- Segmentar público-alvo da campanha
- Enviar notificação da campanha por SMS ou e-mail
- Acompanhar resultados da campanha

#### 3.2.58 Marketing - Segmentação de Clientes
- Criar segmentos de clientes com base em critérios: histórico de compras, faixa etária, localização
- Visualizar clientes por segmento
- Exportar lista de clientes segmentados

#### 3.2.59 Catálogo Online - Produtos Disponíveis
- Cliente visualiza catálogo de produtos disponíveis
- Filtrar produtos por categoria
- Buscar produtos por nome

#### 3.2.60 Catálogo Online - Carrinho de Compras
- Cliente adiciona produtos ao carrinho
- Cliente visualiza total da compra
- Cliente finaliza pedido selecionando forma de pagamento e entrega ou retirada

#### 3.2.61 Catálogo Online - Agendamento de Retirada
- Cliente agenda data e horário para retirada de medicamentos
- Sistema envia confirmação de agendamento por e-mail ou SMS
- Funcionário visualiza agendamentos do dia
- Funcionário marca retirada como concluída

#### 3.2.62 Logística Reversa - Registro de Devolução
- Registrar devolução de medicamento vencido ou não utilizado pelo cliente
- Registrar origem da devolução
- Gerar comprovante de devolução

#### 3.2.63 Logística Reversa - Controle de Descarte
- Listar medicamentos devolvidos aguardando descarte
- Registrar descarte conforme normas sanitárias
- Gerar relatório de descarte

#### 3.2.64 Treinamento - Módulos de Treinamento
- Cadastrar módulo de treinamento: título, conteúdo, duração
- Atribuir módulo a funcionários
- Funcionário acessa conteúdo do módulo

#### 3.2.65 Treinamento - Avaliações
- Funcionário realiza avaliação ao final do módulo
- Sistema registra nota e conclusão do treinamento
- Gestor visualiza progresso de treinamento dos funcionários

#### 3.2.66 Chatbot - Atendimento Automatizado
- Cliente interage com chatbot para tirar dúvidas sobre produtos, horários, localização
- Chatbot responde perguntas frequentes
- Chatbot direciona cliente para atendimento humano quando necessário

#### 3.2.67 Relatórios - Exportação de Dados
- Gerar relatórios: vendas por período, produtos mais vendidos, estoque atual, produtos vencidos, crediário em aberto, comissões
- Exportar relatórios em PDF ou Excel

#### 3.2.68 Relatórios - Relatórios Consolidados por Filial
- Gerar relatórios consolidados de múltiplas filiais
- Comparar desempenho entre filiais
- Exportar relatórios em PDF ou Excel

#### 3.2.69 Configurações - Integrações
- Configurar integração com sistemas de pagamento online
- Configurar integração com sistemas de nota fiscal eletrônica
- Configurar credenciais SNGPC
- Configurar integração com Portal da Drogaria
- Configurar integração com Epharma
- Configurar integração com Farmácia Popular
- Configurar integração com iFood e Rappi
- Configurar integração com sistemas de telemedicina

#### 3.2.70 Configurações - Notificações
- Configurar envio de notificações por SMS ou e-mail
- Definir templates de mensagens
- Ativar/desativar notificações automáticas

#### 3.2.71 Configurações - Contabilidade
- Configurar integração com sistemas de contabilidade
- Sincronizar dados de vendas, compras e despesas
- Gerar arquivo de exportação contábil

#### 3.2.72 Configurações - Balanças Eletrônicas
- Configurar conexão com balanças eletrônicas
- Testar comunicação com balança
- Definir produtos vendidos por peso

#### 3.2.73 Configurações - SEFAZ NF-e
- Configurar credenciais de acesso ao webservice SEFAZ: certificado digital, senha, ambiente (homologação/produção)
- Testar conexão com webservice SEFAZ
- Configurar dados do emitente: CNPJ, razão social, endereço, inscrição estadual

#### 3.2.74 Configurações - Perfis de Acesso
- Visualizar perfis de acesso disponíveis no sistema
- Visualizar permissões de cada perfil
- Perfis disponíveis:
  - Administrador: acesso total ao sistema
  - Gerente: acesso a vendas, estoque, relatórios, cadastros, caixa e financeiro
  - Vendedor/Caixa: acesso ao PDV, abertura/fechamento de caixa, histórico de suas próprias vendas e consulta de produtos
  - Farmacêutico: acesso ao SNGPC, prescrições, manipulação e produtos controlados
  - Entregador: acesso ao módulo de entregas atribuídas a ele

### 3.3 Aplicativo Móvel para Entregadores
- Login com credenciais do sistema
- Visualizar lista de entregas atribuídas
- Visualizar detalhes da entrega: endereço, cliente, produtos
- Marcar entrega como concluída
- Visualizar histórico de entregas realizadas

## 4. Regras de Negócio e Lógica

### 4.1 Produtos Controlados
- Ao adicionar produto controlado no PDV, sistema deve exigir dados da prescrição médica
- Dados de entrada e saída de produtos controlados devem ser enviados ao SNGPC usando credenciais cadastradas

### 4.2 Controle de Validade
- Sistema deve alertar quando produto estiver a 30, 60 ou 90 dias do vencimento
- Produtos vencidos não podem ser vendidos

### 4.3 Venda a Crediário
- Cliente deve estar cadastrado para realizar venda a crediário
- No PDV, ao selecionar crediário como forma de pagamento, sistema solicita número de parcelas e calcula datas de vencimento
- Sistema registra valor total, número de parcelas e datas de vencimento
- Enviar notificação de cobrança 3 dias antes do vencimento

### 4.4 Tele-entrega no PDV
- Ao finalizar venda no PDV, usuário pode selecionar opção de entrega em domicílio
- Se cliente identificado, sistema exibe automaticamente endereço cadastrado do cliente (se existir)
- Usuário pode selecionar endereço cadastrado com um clique ou digitar novo endereço manualmente
- Botão「Novo cadastro de endereço」abre formulário inline para cadastrar novo endereço (rua, número, complemento, bairro, cidade, CEP) e salvar no cadastro do cliente
- Campo de endereço de entrega é pré-preenchido com endereço do cliente quando disponível
- Sistema cria registro de entrega pendente e permite atribuição de entregador

### 4.5 Programa de Fidelidade
- Cliente acumula pontos a cada compra conforme regra cadastrada
- Pontos podem ser resgatados como desconto em compras futuras
- Sistema deve atualizar saldo de pontos automaticamente após venda

### 4.6 Programa de Cashback
- Cliente acumula cashback percentual sobre valor da compra conforme regra cadastrada
- Cashback pode ser usado como desconto em compras futuras
- Cashback possui validade definida nas regras
- Sistema deve atualizar saldo de cashback automaticamente após venda

### 4.7 Emissão de NF-e via SEFAZ
- Nota fiscal deve ser emitida automaticamente ao finalizar venda
- Edge Function chama webservice SEFAZ para transmissão da NF-e
- Sistema recebe retorno de status da SEFAZ:
  - Código 100: NF-e autorizada
  - Código 150: NF-e em processamento
  - Códigos 2XX (ex: 225, 539): NF-e rejeitada com código e descrição do erro
  - Código 302: NF-e denegada
- XML autorizado é armazenado no Supabase Storage
- DANFE em PDF é gerado automaticamente após autorização (código 100 ou 150)
- Cliente recebe nota por e-mail

### 4.8 Geração de DANFE em PDF
- Após NF-e ser autorizada pela SEFAZ (código 100 ou 150), sistema gera automaticamente DANFE em formato PDF
- DANFE contém: dados do emitente, dados do destinatário, chave de acesso (código de barras), número da NF-e, série, data de emissão, natureza da operação, lista de produtos com quantidades/valores, totais, forma de pagamento, protocolo de autorização SEFAZ
- DANFE PDF é armazenado no Supabase Storage
- Botão「Imprimir DANFE」disponível na tela de emissão e histórico de notas para notas autorizadas
- Botão「Baixar DANFE PDF」disponível na tela de emissão e histórico de notas para notas autorizadas

### 4.9 Fluxo de Rejeição e Reenvio de NF-e
- Quando SEFAZ rejeitar NF-e, sistema exibe código de erro e descrição do erro SEFAZ (ex: 539 - Rejeição: CNPJ do emitente inválido)
- Usuário pode corrigir dados da nota rejeitada
- Botão「Reenviar」disponível para notas com status rejeitado
- Sistema registra histórico de tentativas de envio com timestamps
- Reenvio chama novamente Edge Function para transmissão ao SEFAZ

### 4.10 Comissões
- Comissão é calculada sobre o valor total da venda
- Percentual de comissão é definido no cadastro do funcionário
- Comissões são calculadas por período (mensal)

### 4.11 Entregas
- Venda com entrega gera registro de entrega pendente
- Entrega é atribuída a entregador disponível
- Cliente recebe notificação quando entrega for concluída

### 4.12 Convênios
- Venda por convênio registra valor a receber do plano de saúde
- Sistema gera arquivo de cobrança para envio ao convênio
- Reembolso é registrado quando convênio efetuar pagamento

### 4.13 Estoque
- Estoque é atualizado automaticamente após venda
- Sistema alerta quando estoque atingir nível mínimo cadastrado
- Entrada de produtos via pedido de compra atualiza estoque automaticamente
- Transferência entre filiais atualiza estoque de ambas as filiais

### 4.14 Controle de Ponto
- Funcionário registra entrada e saída diariamente
- Sistema calcula horas trabalhadas

### 4.15 Integração com Delivery
- Pedidos de iFood e Rappi são sincronizados automaticamente
- Status do pedido é atualizado nas plataformas conforme andamento
- Comissões das plataformas são registradas automaticamente

### 4.16 Campanhas Promocionais
- Desconto da campanha é aplicado automaticamente no PDV para produtos participantes
- Campanha é válida apenas no período definido
- Notificações são enviadas ao público-alvo segmentado

### 4.17 Múltiplas Filiais
- Cada venda, estoque e funcionário é vinculado a uma filial específica
- Relatórios podem ser gerados por filial ou consolidados
- Transferências de produtos entre filiais são registradas

### 4.18 Receituário de Manipulação
- Pedido de manipulação deve estar vinculado a uma fórmula cadastrada
- Prescrição médica é obrigatória para fórmulas controladas
- Cliente é notificado quando pedido estiver pronto

### 4.19 Telemedicina
- Consulta gera prescrição digital que pode ser vinculada à venda
- Link de acesso à consulta é enviado ao cliente antes do horário agendado

### 4.20 Catálogo Online
- Cliente pode finalizar pedido online e escolher entrega ou retirada
- Pedidos online são integrados ao sistema de vendas
- Agendamento de retirada gera notificação para funcionário

### 4.21 Controle de Temperatura
- Leituras de temperatura são registradas periodicamente
- Alertas são enviados quando temperatura sair da faixa ideal
- Produtos termolábeis devem ser armazenados em ambientes monitorados

### 4.22 Logística Reversa
- Devolução de medicamentos gera registro de descarte pendente
- Descarte deve seguir normas sanitárias
- Relatório de descarte é gerado para fins de auditoria

### 4.23 Treinamento de Funcionários
- Funcionário deve concluir módulo e avaliação para receber certificação
- Gestor acompanha progresso de treinamento

### 4.24 Chatbot
- Chatbot responde perguntas frequentes automaticamente
- Chatbot direciona para atendimento humano em casos complexos

### 4.25 Análise Preditiva
- Previsão de demanda é calculada com base em histórico de vendas
- Sistema sugere quantidade de compra para evitar ruptura ou excesso de estoque

### 4.26 Balanças Eletrônicas
- Peso capturado da balança é usado automaticamente no PDV
- Produtos vendidos por peso devem estar configurados no sistema

### 4.27 Integração Contábil
- Dados de vendas, compras e despesas são sincronizados com sistema de contabilidade
- Arquivo de exportação contábil é gerado conforme padrão do sistema integrado

### 4.28 SNGPC
- Entradas de produtos controlados devem ser enviadas ao SNGPC
- Saídas (vendas) de produtos controlados devem ser enviadas ao SNGPC
- Sistema gera XML para cada envio
- Histórico de envios registra status (pendente, enviado, erro)
- Reenvio manual é permitido em caso de falha

### 4.29 Portal da Drogaria
- Pedidos de compra são sincronizados automaticamente com Portal da Drogaria
- Preços e disponibilidade de produtos são consultados em tempo real
- Notas fiscais de entrada são importadas e dão entrada automática no estoque

### 4.30 Epharma
- Ao processar venda com Epharma, sistema consulta elegibilidade do paciente
- Desconto Epharma é aplicado automaticamente
- Receita digital e autorização são enviadas à Epharma

### 4.31 Farmácia Popular
- Ao processar venda com Farmácia Popular, sistema valida CPF do paciente
- Subsídio do programa é aplicado automaticamente
- Relatórios de reembolso são gerados para envio ao governo

### 4.32 Múltiplas Formas de Pagamento no PDV
- PDV permite selecionar múltiplas formas de pagamento simultâneas na mesma venda
- Sistema calcula valor restante após cada forma de pagamento adicionada
- Troco é calculado automaticamente para pagamento em dinheiro

### 4.33 Impressão de Cupom Fiscal
- Após finalizar venda no PDV, sistema exibe modal com cupom fiscal formatado
- Cupom contém: dados da farmácia, itens vendidos com quantidades e valores, forma de pagamento, total, troco, dados do cliente se identificado, número da venda, data e hora
- Impressão utiliza window.print() com CSS @media print para ocultar elementos da tela

### 4.34 Filtros no Histórico SNGPC
- Histórico de envios SNGPC permite filtrar por data início e data fim
- Filtros adicionais: tipo (entrada/saída) e status (pendente, enviado, erro)
- Botão para limpar todos os filtros aplicados

### 4.35 Sistema de Permissões por Perfil
- Cada funcionário possui um perfil de acesso atribuído no cadastro
- Perfis disponíveis:
  - Administrador: acesso total ao sistema, incluindo configurações, relatórios, cadastros, financeiro, caixa e módulo financeiro
  - Gerente: acesso a vendas, estoque, relatórios, cadastros, caixa e módulo financeiro, mas sem configurações avançadas
  - Vendedor/Caixa: acesso ao PDV, abertura/fechamento de caixa, histórico de suas próprias vendas e consulta de produtos
  - Farmacêutico: acesso ao SNGPC, prescrições, manipulação e produtos controlados
  - Entregador: acesso apenas ao módulo de entregas atribuídas a ele
- Controle de permissões implementado no frontend: menu lateral exibe apenas itens permitidos para o perfil do usuário logado
- Controle de permissões implementado no banco de dados via RLS do Supabase: usuário só acessa dados permitidos para seu perfil
- Páginas e funcionalidades não autorizadas são bloqueadas ou ocultadas

### 4.36 Cadastro de Múltiplos Endereços para Cliente
- Cliente pode ter múltiplos endereços cadastrados
- No PDV, ao selecionar tele-entrega, sistema exibe lista de endereços cadastrados do cliente
- Usuário pode selecionar endereço existente ou cadastrar novo endereço inline
- Novo endereço cadastrado é salvo no cadastro do cliente para uso futuro

### 4.37 Gestão de Pré-Vendas
- Pré-venda é armazenada na tabela pre_sales do Supabase
- Cada pré-venda contém: lista de produtos, cliente (opcional), observações, status (em aberto, finalizada, cancelada), data de criação
- Ao clicar em「Finalizar no PDV」, sistema carrega os itens da pré-venda diretamente no carrinho do PDV
- Após finalizar venda no PDV, status da pré-venda é atualizado para「finalizada」
- Pré-venda cancelada não pode ser finalizada no PDV

### 4.38 Busca e Seleção de Produtos em Pré-Vendas
- Tela de Pré-Vendas possui campo de busca de produtos por código de barras, nome ou categoria
- Ao digitar no campo de busca, sistema exibe lista de produtos correspondentes
- Ao clicar em produto nos resultados da busca, produto é adicionado ao carrinho da pré-venda
- Carrinho exibe produtos adicionados com quantidades e valores
- Usuário pode editar quantidade ou remover produto do carrinho

### 4.39 CRUD Completo de Pré-Vendas
- Criar: usuário cria nova pré-venda adicionando produtos, identificando cliente (opcional) e inserindo observações
- Ler: usuário lista todas as pré-vendas com filtros por status, cliente ou período
- Atualizar: usuário edita pré-venda existente modificando produtos, cliente ou observações
- Deletar: usuário cancela pré-venda alterando status para「cancelada」

### 4.40 Revisão Geral de Módulos
- Todos os módulos do sistema devem estar funcionando corretamente: PDV, Pré-Vendas, NF-e, SNGPC, Estoque, Clientes, Produtos, Vendas, Dashboard, Caixa, Financeiro
- Bugs e inconsistências devem ser corrigidos
- Funcionalidades devem estar integradas e operacionais

### 4.41 Design Visual e Paleta de Cores
- Sistema utiliza paleta de cores moderna e profissional voltada para farmácia/saúde
- Cores de status padronizadas:
  - Sucesso: verde
  - Erro: vermelho
  - Aviso: amarelo/laranja
  - Informação: azul
- Gradientes sutis aplicados no header e sidebar
- Contraste adequado entre texto e fundo para legibilidade
- Hierarquia visual clara com uso de tamanhos de fonte, pesos e espaçamentos
- Consistência visual em todos os módulos

### 4.42 Responsividade Completa
- Todas as páginas funcionam corretamente em dispositivos móveis (largura mínima 375px) e tablets
- Menu lateral transformado em menu hamburguer no mobile
- Sidebar exibida como drawer/sheet no mobile
- Tabelas com scroll horizontal no mobile quando necessário
- Cards empilhados verticalmente no mobile
- Formulários com campos em coluna única no mobile
- Botões com tamanho mínimo de 48px para facilitar toque em dispositivos móveis
- Layout adaptativo que reorganiza elementos conforme tamanho da tela
- Imagens e gráficos responsivos que se ajustam ao tamanho da tela

### 4.43 Abertura e Fechamento de Caixa
- Operador deve abrir o caixa antes de iniciar vendas, informando valor inicial em dinheiro
- Sistema registra todas as movimentações financeiras do dia vinculadas ao caixa aberto
- Ao fechar o caixa, operador informa valores contados por forma de pagamento
- Sistema calcula diferença entre valor esperado e valor informado para cada forma de pagamento
- Caixa fechado não permite novas vendas até próxima abertura
- Cada abertura/fechamento é vinculado ao operador e à filial

### 4.44 Contas a Receber (Crediário)
- Parcelas de crediário geradas no PDV são automaticamente registradas no módulo de Contas a Receber
- Parcelas vencidas e não pagas são marcadas como inadimplentes
- Notificação de cobrança é enviada 3 dias antes do vencimento e no dia do vencimento
- Carnê em PDF contém todas as parcelas do cliente com datas e valores
- Registro de recebimento atualiza status da parcela para pago

### 4.45 Contas a Pagar
- Contas a pagar são categorizadas (fornecedor, aluguel, energia, salário, outros)
- Contas vencidas e não pagas são destacadas visualmente
- Relatório de fluxo de caixa consolida entradas (recebimentos) e saídas (pagamentos) por período
- Cada conta a pagar é vinculada a uma filial

## 5. Exceções e Situações de Contorno

| Situação | Tratamento |
|----------|------------|
| Produto sem código de barras | Permitir busca por nome |
| Cliente não cadastrado | Permitir venda sem identificação, mas sem acúmulo de pontos ou cashback |
| Falha no envio ao SNGPC | Armazenar dados localmente e permitir reenvio manual |
| Falha na emissão de NF-e | Permitir reemissão manual |
| NF-e rejeitada pela SEFAZ | Exibir código e descrição do erro, permitir correção de dados e reenvio |
| Falha na geração de DANFE PDF | Permitir nova tentativa de geração |
| Produto controlado sem prescrição | Bloquear venda |
| Produto vencido | Bloquear venda |
| Estoque insuficiente | Alertar e bloquear venda |
| Falha em pagamento online | Permitir escolha de outra forma de pagamento |
| Entregador sem entregas | Exibir mensagem informativa no aplicativo |
| Cliente sem saldo de pontos | Não permitir resgate |
| Cliente sem saldo de cashback | Não permitir uso |
| Convênio sem cadastro | Bloquear venda por convênio |
| Falha na sincronização com delivery | Permitir registro manual do pedido |
| Temperatura fora da faixa | Enviar alerta e registrar ocorrência |
| Balança eletrônica desconectada | Permitir entrada manual do peso |
| Falha na integração contábil | Permitir exportação manual de arquivo |
| Chatbot sem resposta | Direcionar para atendimento humano |
| Pedido de manipulação sem fórmula | Bloquear criação do pedido |
| Consulta de telemedicina sem link | Permitir reenvio do link |
| Agendamento de retirada fora do horário | Bloquear agendamento |
| Falha na integração com Portal da Drogaria | Permitir criação manual de pedido |
| Paciente não elegível para Epharma | Bloquear venda com desconto Epharma |
| Paciente não elegível para Farmácia Popular | Bloquear venda subsidiada |
| Produto não coberto pela Farmácia Popular | Alertar e bloquear venda subsidiada |
| Falha na consulta de elegibilidade | Permitir venda sem desconto/subsídio |
| Falha na impressão do cupom fiscal | Permitir nova tentativa de impressão |
| Filtros de data inválidos no SNGPC | Exibir mensagem de erro e solicitar correção |
| Usuário tenta acessar página não autorizada | Bloquear acesso e exibir mensagem de permissão negada |
| Cliente sem endereço cadastrado | Permitir cadastro de novo endereço inline no PDV |
| Tele-entrega sem endereço informado | Bloquear finalização da venda até endereço ser informado |
| Pré-venda sem produtos | Bloquear criação da pré-venda |
| Pré-venda cancelada | Não permitir finalização no PDV |
| Falha na conexão com webservice SEFAZ | Exibir mensagem de erro e permitir nova tentativa |
| Certificado digital inválido ou expirado | Bloquear emissão de NF-e e solicitar atualização do certificado |
| Busca de produtos em Pré-Vendas sem resultados | Exibir mensagem informativa |
| Produto não selecionado ao clicar na busca | Corrigir mecanismo de seleção para adicionar produto ao carrinho |
| Edição de pré-venda sem alterações | Permitir salvar sem modificações |
| Exclusão de pré-venda finalizada | Bloquear exclusão e permitir apenas cancelamento |
| Acesso ao sistema em tela pequena (mobile) | Exibir menu hamburguer e layout responsivo |
| Tabela muito larga no mobile | Permitir scroll horizontal |
| Botão muito pequeno para toque | Garantir tamanho mínimo de 48px |
| Tentativa de venda com caixa fechado | Bloquear venda e solicitar abertura de caixa |
| Caixa já aberto pelo mesmo operador | Bloquear nova abertura e exibir mensagem informativa |
| Diferença no fechamento de caixa | Registrar diferença e permitir fechamento com observação |
| Parcela de crediário vencida | Destacar como inadimplente e enviar notificação de cobrança |
| Pagamento de parcela com valor diferente do esperado | Registrar valor recebido e calcular saldo restante |
| Conta a pagar vencida e não paga | Destacar visualmente como vencida |
| Lançamento de conta a pagar sem categoria | Exigir seleção de categoria antes de salvar |

## 6. Critérios de Aceitação

1. Usuário realiza login no sistema
2. Sistema exibe menu lateral com itens permitidos para o perfil do usuário logado
3. Operador abre o caixa informando valor inicial em dinheiro e sistema registra abertura
4. Usuário acessa PDV e realiza venda com múltiplas formas de pagamento
5. Sistema emite NF-e via webservice SEFAZ e recebe retorno de status autorizada (código 100)
6. Sistema gera DANFE em PDF automaticamente e armazena XML no Supabase Storage
7. Sistema exibe modal com cupom fiscal e usuário imprime
8. Sistema envia dados de produtos controlados ao SNGPC
9. Sistema atualiza estoque, saldo de pontos e cashback do cliente
10. Operador fecha o caixa, informa valores contados por forma de pagamento e sistema exibe diferença por forma de pagamento e total
11. Usuário acessa Conferência de Caixa e visualiza relatório detalhado com total esperado vs. informado por forma de pagamento
12. Usuário acessa Contas a Receber, visualiza parcelas em aberto e registra recebimento de parcela
13. Sistema atualiza status da parcela para pago e exibe saldo atualizado
14. Usuário emite carnê em PDF com parcelas do cliente
15. Usuário acessa Contas a Pagar, lança nova conta com categoria e data de vencimento
16. Usuário registra pagamento da conta e sistema atualiza status para pago
17. Usuário visualiza relatório de fluxo de caixa com entradas e saídas por período
18. Usuário acessa Pré-Vendas, cria pré-venda, clica em「Finalizar no PDV」e sistema carrega itens no carrinho
19. Usuário tenta emitir NF-e com dados incorretos, SEFAZ rejeita com código 539, usuário corrige e reenvia com sucesso
20. Usuário acessa dashboard com indicadores atualizados de múltiplas filiais
21. Usuário acessa sistema em dispositivo móvel (375px) e visualiza menu hamburguer e layout responsivo

## 7. Funcionalidades Não Implementadas Nesta Versão

- Integração com sistemas de gestão hospitalar
- Módulo de prescrição eletrônica para médicos
- Sistema de agendamento de vacinas
- Integração com sistemas de planos de saúde para autorização prévia
- Módulo de gestão de consultórios dentro da farmácia
- Sistema de reconhecimento facial para controle de acesso
- Integração com dispositivos IoT para monitoramento de estoque
- Módulo de gestão de franquias
- Sistema de gamificação para funcionários
- Integração com sistemas de transporte para rastreamento de entregas
- Módulo de gestão de resíduos perigosos
- Sistema de recomendação de produtos baseado em IA
- Integração com sistemas de saúde pública
- Módulo de gestão de ensaios clínicos
- Sistema de videoconferência integrado para telemedicina
- Edição de permissões customizadas por perfil
- Criação de novos perfis de acesso personalizados
- Auditoria detalhada de acessos por usuário
- Cancelamento de NF-e via webservice SEFAZ
- Carta de Correção Eletrônica (CC-e)
- Inutilização de numeração de NF-e
- Consulta de status de NF-e na SEFAZ
- Importação de XML de NF-e de terceiros
- Emissão de NFC-e (Nota Fiscal de Consumidor Eletrônica)
- Integração com SAT Fiscal
- Modo escuro (dark mode)
- Personalização de paleta de cores por usuário
- Temas customizados por filial
- Emissão de boleto bancário registrado
- Integração com sistema de cobrança bancária automatizada