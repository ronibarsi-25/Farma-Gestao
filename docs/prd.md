# Documento de Requisitos

## 1. Visão Geral da Aplicação

### 1.1 Nome da Aplicação
FarmaGestão - Sistema de Gestão de Farmácia

### 1.2 Descrição
Aplicação web responsiva para gestão integral de farmácias e drogarias, contemplando ponto de venda (PDV), pré-venda mobile e desktop com envio ao caixa e orçamentação via WhatsApp Web, caderno digital de faltas, assistente de pedidos de reposição, fichário de clientes e convênios, balanço de estoque com loja aberta, consulta ágil de preços e estoque, emissão de notas fiscais, conferência e relatórios consolidados de caixa, controle granular de acesso por perfis, suporte à Reforma Tributária (CBS, IBS, IS) e integrações do setor farmacêutico.

## 2. Usuários e Cenários de Uso

### 2.1 Usuários-Alvo
- Administradores e gerentes de farmácia
- Farmacêuticos responsáveis
- Balconistas e operadores de pré-venda
- Operadores de caixa (PDV)
- Gestores de compras e estoque
- Gestores fiscais e contábeis

### 2.2 Cenários Principais
- Realizar pré-venda via smartphone ou terminal de balcão e encaminhar instantaneamente para finalização no caixa físico ou gerar link de orçamento para WhatsApp Web.
- Enviar orçamento com produtos, quantidades, valores e total diretamente ao WhatsApp do cliente usando link oficial.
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
│   │   └── Painel de Envio de Orçamento (WhatsApp Web)
│   └── Fila de Pré-Vendas Pendentes e Orçamentos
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
- Interface responsiva adaptada para operação em smartphones e terminais desktop.
- Campo de busca de produtos com foco automático inicial para digitação rápida.
- Atalhos de teclado em terminais desktop (`F1` para nova venda, `F2` para tele-entrega, `F3` para enviar ao caixa, `Esc` para cancelar).
- Seleção de cliente, tele-entrega ou retirada balcão.
- Botão「Encaminhar ao Caixa」: envia a pré-venda instantaneamente para a fila do PDV com status pendente de pagamento.
- Painel integrado de Orçamento via WhatsApp:
  - Campo de confirmação/edição do número de telefone com DDD do cliente selecionado.
  - Área de pré-visualização formatada do orçamento, contendo identificação da farmácia, data, lista de itens com quantidades, valores unitários e valor total.
  - Botão「Copiar Mensagem」: copia o texto formatado do orçamento para a área de transferência do dispositivo.
  - Botão「Abrir no WhatsApp Web」: aciona a abertura de nova aba direcionada à URL oficial (`web.whatsapp.com/send` ou `wa.me`) com o número do destinatário e o texto codificado em formato URI.
  - Registro de auditoria no histórico da pré-venda com carimbo de data/hora do disparo e status de envio de orçamento.
- Gerenciamento de fila de pré-vendas com cancelamento, edição, reenvio e visualização de status de orçamento.

#### 3.2.5 Consulta de Preços
- Tela dedicada de consulta rápida acessível por atalho ou botão fixo.
- Busca por código de barras, código interno, nome comercial ou princípio ativo.
- Exibição destacada de: Preço de Tabela, Preço Promocional, Estoque Atual por Filial, Localização Física (Prateleira/Gaveta) e Princípio Ativo.

#### 3.2.6 Fichário de Clientes
- Centralização da ficha integral do cliente com busca por CPF, nome ou código.
- Exibição de limite de crédito, saldo devedor atual, títulos em aberto e parcelas a vencer no crediário.
- Histórico completo de compras, pré-vendas e orçamentos enviados.
- Registro de observações comerciais, restrições e convênios vinculados.

#### 3.2.7 Caderno de Faltas
- Registro manual ou automático de produtos procurados por clientes e não encontrados no estoque.
- Campos de registro: Produto, Quantidade Solicitada, Nível de Prioridade (Alta, Média, Baixa), Cliente Interessado, Operador e Status.
- Filtros por período, prioridade, status e fornecedor.
- Integração direta com o Assistente de Pedidos para conversão de faltas em compras.

#### 3.2.8 Assistente de Pedidos de Reposição
- Motor de sugestão de compras baseado no cruzamento de: Saldo Atual de Estoque, Estoque Mínimo, Média Diária de Vendas e Caderno de Faltas.
- Geração de sugestão agrupada por Fornecedor ou Fabricante.
- Ajuste manual das quantidades sugeridas antes da confirmação.
- Exportação ou conversão direta da sugestão em Pedido de Compra formal.

#### 3.2.9 Balanço Loja Aberta (Inventário Contínuo)
- Realização de inventário e contagem física sem necessidade de interrupção das vendas.
- Abertura de sessões de contagem por setor, prateleira, grupo de produtos ou lista específica.
- Algoritmo de compensação automática de vendas realizadas durante a contagem.
- Apuração de divergências com cálculo do impacto financeiro.
- Botão de aplicação de ajustes com justificativa obrigatória e registro de auditoria.

#### 3.2.10 Cadastros
- Clientes: dados cadastrais, telefone/celular principal, múltiplos endereços, convênios e limite de crediário.
- Produtos: código de barras, descrição, fabricante, custo, margem, preço de venda, estoque mínimo, localização e aba de Tributação 2027 (CBS/IBS/IS).
- Grupos de Produtos: categorização e comissões.
- Fornecedores, Funcionários e Filiais.

#### 3.2.11 Caixa e Relatório Consolidado
- Registro de Abertura de Caixa, Sangrias e Suprimentos com justificativa.
- Fechamento de Caixa cego pelo operador.
- Relatório Consolidado de Caixa com resumo financeiro integral e apuração de diferenças.
- Conferência Administrativa com aprovação formal e geração de PDF.

#### 3.2.12 Fiscal e Tributação
- Emissão, cancelamento, inutilização e consulta de NF-e via webservice SEFAZ.
- Módulo de configuração da Reforma Tributária (CBS, IBS, IS) com alíquotas padrão e regime de transição.
- Simulação tributária para validação de regras fiscais.

#### 3.2.13 Integrações do Setor Farmacêutico
- SNGPC: movimentação de medicamentos controlados e antimicrobianos.
- Farmácia Popular: autorização de transações e validação de receita.
- Epharma e PBMs: consulta de elegibilidade e autorização de venda.
- Portal da Drogaria: sincronização de pedidos e notas de entrada.

#### 3.2.14 Controle de Acesso e Segurança
- Gestão de Perfis de Acesso com controle granular por módulo.
- Matriz de permissões: Leitura, Inclusão, Edição, Exclusão e Operações Especiais.
- Persistência e integridade em banco de dados central.

## 4. Regras de Negócio e Lógica

### 4.1 Ciclo de Pré-Venda e Envio ao Caixa
- A pré-venda gerada no celular ou terminal web registra os itens, quantidades, valores e identificação do cliente e atendente.
- Ao acionar「Encaminhar ao Caixa」, a pré-venda assume o status「Pendente no Caixa」e gera um identificador único de chamada.
- O operador do PDV importa a pré-venda pelo código ou seleção em lista para recebimento.
- O estoque físico é baixado no momento da conclusão do pagamento no PDV.

### 4.2 Geração e Envio de Orçamento via WhatsApp
- O painel de WhatsApp utiliza exclusivamente o protocolo de link oficial (`https://web.whatsapp.com/send?phone=DDI+DDD+NUMERO&text=MENSAGEM_CODIFICADA` ou formato `https://wa.me/DDI+DDD+NUMERO?text=MENSAGEM_CODIFICADA`), sem uso de APIs não oficiais.
- A mensagem gerada padroniza o texto com: Cabeçalho com nome da Farmácia, Identificação da Pré-Venda/Orçamento, Lista de Produtos (Nome, Quantidade, Valor Unitário, Subtotal), Valor Total e Validade da Proposta.
- Ao clicar em「Abrir no WhatsApp Web」, a aplicação abre a sessão no navegador conectado na máquina do usuário e registra no banco de dados o evento com data/hora e identificador do operador.
- Caso o telefone do cliente não contenha DDD válido, o sistema exige correção prévia antes de habilitar a abertura do link.

### 4.3 Caderno de Faltas e Assistente de Pedidos
- Cada registro no Caderno de Faltas incrementa o contador de demanda reprimida do produto.
- O Assistente de Pedidos calcula a quantidade de reposição sugerida: `Qtd Sugerida = (Consumo Médio Diário * Dias de Cobertura) + Qtd em Falta + Estoque de Segurança - Estoque Atual - Pedidos Já Emitidos em Trânsito`.
- Ao gerar pedido contendo itens de falta, o status é alterado para「Em Pedido」.

### 4.4 Balanço Loja Aberta e Compensação de Vendas
- Ao iniciar a contagem, o sistema armazena o carimbo de data/hora inicial.
- Quantidade Teórica Final = `Estoque Inicial - Vendas Durante Contagem + Entradas Durante Contagem`.
- Divergência = `Quantidade Contada - Quantidade Teórica Final`.
- A aprovação aplica o ajuste no banco de dados com registro em log de auditoria.

### 4.5 Consulta Rápida de Preços
- Opera de forma não bloqueante e apresenta o preço final vigente e saldo em estoque.

### 4.6 Consolidação de Caixa e Controle de Acesso
- O Relatório Consolidado de Caixa computa `Saldo Final Esperado = Fundo Inicial + Suprimentos + Vendas (Dinheiro) - Sangrias`.
- Todo acesso a operações críticas requer perfil com permissão autorizada.

### 4.7 Regras da Reforma Tributária (CBS, IBS, IS)
- Aplicação de alíquotas conforme classificação do item e gravação dos dados calculados na transação.

## 5. Exceções e Situações de Contorno

| Situação | Tratamento |
|---|---|
| Telefone do cliente ausente ou com formato inválido para WhatsApp | Exibe aviso em destaque no painel e solicita preenchimento do DDD e número antes de liberar o botão de abertura do WhatsApp |
| Pré-venda importada no PDV contém item cujo estoque se esgotou | Se venda sem estoque estiver permitida, exibe aviso e prossegue; caso contrário, bloqueia a finalização até ajuste |
| Venda realizada simultaneamente à contagem no Balanço Loja Aberta | O motor de inventário compensa a baixa da venda no saldo teórico sem gerar falsa divergência |
| Produto buscado no PDV/Consulta não cadastrado | Exibe alerta e oferece atalho para registro no Caderno de Faltas ou Cadastro de Produtos |
| Operador sem permissão tenta realizar sangria ou aprovar balanço | Solicita credenciais de supervisor/administrador ou nega a operação |
| Divergência identificada no fechamento de caixa | Exibe a diferença no Relatório Consolidado e marca a conferência como pendente |

## 6. Critérios de Aceitação

1. O balconista cria uma pré-venda, adiciona itens e pode acionar「Encaminhar ao Caixa」, disponibilizando-a imediatamente na fila de importação do PDV.
2. Na tela de Pré-Venda, o operador pode abrir o painel de WhatsApp, visualizar o telefone do cliente vinculado (ou preencher manualmente), conferir a prévia formatada do orçamento e acionar「Copiar Mensagem」ou「Abrir no WhatsApp Web」.
3. O acionamento de「Abrir no WhatsApp Web」abre uma nova aba do navegador direcionada à URL oficial com número do cliente e texto do orçamento codificado em URI, registrando data/hora e status no histórico da pré-venda.
4. O operador do PDV localiza e importa a pré-venda pendente, processa as formas de pagamento informadas e conclui a venda com baixa de estoque e emissão fiscal.
5. O usuário realiza a Consulta de Preços informando código de barras ou descrição e obtém preço de venda, promoções, localização física e estoque atual.
6. O usuário registra demanda não atendida no Caderno de Faltas com produto, quantidade, prioridade e status, visualizando o registro na listagem com filtros operacionais.
7. O Assistente de Pedidos calcula e exibe a sugestão de compras cruzando estoque mínimo, giro médio diário e demandas do Caderno de Faltas.
8. O responsável executa a contagem de itens no Balanço Loja Aberta com movimentação de vendas em paralelo, apura as divergências líquidas compensadas e aplica os ajustes de estoque.
9. A consulta ao Fichário do Cliente exibe dados cadastrais, limite de crédito disponível, parcelas de crediário em aberto e histórico detalhado de compras e orçamentos anteriores.
10. O Relatório Consolidado de Caixa apresenta o extrato completo da sessão de caixa contendo valor de abertura, suprimentos, sangrias, vendas por modalidade de pagamento e divergências apuradas.

## 7. Funcionalidades Não Implementadas Nesta Versão

- Envio automatizado de mensagens via API oficial paga do WhatsApp Business Cloud
- Chatbot de atendimento receptivo para fechamento de vendas direto no WhatsApp
- Módulo hospitalar de dispensação em leito e controle de enfermagem
- Reconhecimento facial para login de operadores