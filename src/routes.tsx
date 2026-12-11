import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import PDVPage from './pages/PDVPage';
import ClientesPage from './pages/ClientesPage';
import ProdutosPage from './pages/ProdutosPage';
import FornecedoresPage from './pages/FornecedoresPage';
import FuncionariosPage from './pages/FuncionariosPage';
import FiliaisPage from './pages/FiliaisPage';
import VendasPage from './pages/VendasPage';
import CrediarioPage from './pages/CrediarioPage';
import EstoquePage from './pages/EstoquePage';
import ValidadePage from './pages/ValidadePage';
import PedidosCompraPage from './pages/PedidosCompraPage';
import TemperaturaPage from './pages/TemperaturaPage';
import DemandaPage from './pages/DemandaPage';
import SngpcPage from './pages/SngpcPage';
import NfePage from './pages/NfePage';
import FidelidadePage from './pages/FidelidadePage';
import CashbackPage from './pages/CashbackPage';
import PrescricoesPage from './pages/PrescricoesPage';
import ManipulacaoPage from './pages/ManipulacaoPage';
import TelemedicinaPage from './pages/TelemedicinaPage';
import ConveniosPage from './pages/ConveniosPage';
import PortalDrogariaPage from './pages/PortalDrogariaPage';
import EpharmaPage from './pages/EpharmaPage';
import FarmaciaPopularPage from './pages/FarmaciaPopularPage';
import ComissoesPage from './pages/ComissoesPage';
import PontoPage from './pages/PontoPage';
import EntregasPage from './pages/EntregasPage';
import MarketingPage from './pages/MarketingPage';
import CatalogoPage from './pages/CatalogoPage';
import LogisticaReversaPage from './pages/LogisticaReversaPage';
import TreinamentoPage from './pages/TreinamentoPage';
import ChatbotPage from './pages/ChatbotPage';
import RelatoriosPage from './pages/RelatoriosPage';
import ConfiguracoesPage from './pages/ConfiguracoesPage';
import PerfisAcessoPage from './pages/PerfisAcessoPage';
import PreVendasPage from './pages/PreVendasPage';
import CaixaPage from './pages/CaixaPage';
import ContasReceberPage from './pages/ContasReceberPage';
import ContasPagarPage from './pages/ContasPagarPage';
import EntradaMercadoriasPage from './pages/EntradaMercadoriasPage';
import ImportacaoPage from './pages/ImportacaoPage';
import GruposProdutosPage from './pages/GruposProdutosPage';
import TributacaoPage from './pages/TributacaoPage';
import FaltasPage from './pages/FaltasPage';
import BalancoPage from './pages/BalancoPage';
import ConsultaPrecoPage from './pages/ConsultaPrecoPage';
import FicharioPage from './pages/FicharioPage';
import RelatorioCaixaPage from './pages/RelatorioCaixaPage';

export interface RouteConfig {
  name: string;
  path: string;
  element: ReactNode;
  visible?: boolean;
  /** Accessible without login. Routes without this flag require authentication. */
  public?: boolean;
}

export const routes: RouteConfig[] = [
  { name: 'Root', path: '/', element: <Navigate to="/dashboard" replace />, public: false },
  { name: 'Login', path: '/login', element: <LoginPage />, public: true },
  { name: 'Dashboard', path: '/dashboard', element: <DashboardPage /> },
  { name: 'PDV', path: '/pdv', element: <PDVPage /> },
  { name: 'Pré-Vendas', path: '/pre-vendas', element: <PreVendasPage /> },
  { name: 'Consulta de Preço', path: '/consulta-preco', element: <ConsultaPrecoPage /> },
  // Cadastros
  { name: 'Clientes', path: '/clientes', element: <ClientesPage /> },
  { name: 'Fichário', path: '/fichario', element: <FicharioPage /> },
  { name: 'Produtos', path: '/produtos', element: <ProdutosPage /> },
  { name: 'Grupos de Produtos', path: '/grupos-produtos', element: <GruposProdutosPage /> },
  { name: 'Fornecedores', path: '/fornecedores', element: <FornecedoresPage /> },
  { name: 'Funcionários', path: '/funcionarios', element: <FuncionariosPage /> },
  { name: 'Filiais', path: '/filiais', element: <FiliaisPage /> },
  // Vendas
  { name: 'Vendas', path: '/vendas', element: <VendasPage /> },
  { name: 'Crediário', path: '/crediario', element: <CrediarioPage /> },
  // Caixa
  { name: 'Caixa', path: '/caixa', element: <CaixaPage /> },
  { name: 'Relatório de Caixa', path: '/relatorio-caixa', element: <RelatorioCaixaPage /> },
  // Financeiro
  { name: 'Contas a Receber', path: '/contas-receber', element: <ContasReceberPage /> },
  { name: 'Contas a Pagar', path: '/contas-pagar', element: <ContasPagarPage /> },
  // Estoque
  { name: 'Estoque', path: '/estoque', element: <EstoquePage /> },
  { name: 'Caderno de Faltas', path: '/faltas', element: <FaltasPage /> },
  { name: 'Balanço Loja Aberta', path: '/balanco', element: <BalancoPage /> },
  { name: 'Entrada de Mercadorias', path: '/entrada-mercadorias', element: <EntradaMercadoriasPage /> },
  { name: 'Validade', path: '/validade', element: <ValidadePage /> },
  { name: 'Pedidos de Compra', path: '/pedidos-compra', element: <PedidosCompraPage /> },
  { name: 'Temperatura', path: '/temperatura', element: <TemperaturaPage /> },
  { name: 'Demanda', path: '/demanda', element: <DemandaPage /> },
  // Regulatório
  { name: 'SNGPC', path: '/sngpc', element: <SngpcPage /> },
  { name: 'NF-e', path: '/nfe', element: <NfePage /> },
  { name: 'NF-e (alias)', path: '/notas-fiscais', element: <NfePage /> },
  { name: 'Portal da Drogaria', path: '/portal-drogaria', element: <PortalDrogariaPage /> },
  { name: 'Epharma', path: '/epharma', element: <EpharmaPage /> },
  { name: 'Farmácia Popular', path: '/farmacia-popular', element: <FarmaciaPopularPage /> },
  // Fidelidade
  { name: 'Fidelidade', path: '/fidelidade', element: <FidelidadePage /> },
  { name: 'Cashback', path: '/cashback', element: <CashbackPage /> },
  // Clínico
  { name: 'Prescrições', path: '/prescricoes', element: <PrescricoesPage /> },
  { name: 'Manipulação', path: '/manipulacao', element: <ManipulacaoPage /> },
  { name: 'Telemedicina', path: '/telemedicina', element: <TelemedicinaPage /> },
  { name: 'Convênios', path: '/convenios', element: <ConveniosPage /> },
  // RH
  { name: 'Comissões', path: '/comissoes', element: <ComissoesPage /> },
  { name: 'Ponto', path: '/ponto', element: <PontoPage /> },
  // Operações
  { name: 'Entregas', path: '/entregas', element: <EntregasPage /> },
  { name: 'Marketing', path: '/marketing', element: <MarketingPage /> },
  { name: 'Catálogo', path: '/catalogo', element: <CatalogoPage /> },
  { name: 'Logística Reversa', path: '/logistica-reversa', element: <LogisticaReversaPage /> },
  // Extras
  { name: 'Treinamento', path: '/treinamento', element: <TreinamentoPage /> },
  { name: 'Chatbot', path: '/chatbot', element: <ChatbotPage /> },
  { name: 'Importação de Dados', path: '/importacao', element: <ImportacaoPage /> },
  { name: 'Relatórios', path: '/relatorios', element: <RelatoriosPage /> },
  { name: 'Tributação / Reforma 2027', path: '/tributacao', element: <TributacaoPage /> },
  { name: 'Configurações', path: '/configuracoes', element: <ConfiguracoesPage /> },
  { name: 'Perfis de Acesso', path: '/perfis-acesso', element: <PerfisAcessoPage /> },
];
