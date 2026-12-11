import type { UserRole } from '@/types';

// ---------------------------------------------------------------------------
// Definição central de módulos configuráveis
// ---------------------------------------------------------------------------
export interface ModuleDefinition {
  key: string;        // usado como module_key no banco
  label: string;
  group: string;      // grupo de navegação correspondente
  paths: string[];    // paths protegidos
}

export const ALL_MODULES: ModuleDefinition[] = [
  // PDV / Vendas
  { key: 'pdv',           label: 'PDV / Caixa',        group: 'PDV / Caixa',   paths: ['/pdv'] },
  { key: 'pre_vendas',    label: 'Pré-Vendas',          group: 'Pré-Vendas',    paths: ['/pre-vendas'] },
  { key: 'consulta_preco',label: 'Consulta de Preço',   group: 'PDV / Caixa',   paths: ['/consulta-preco'] },
  { key: 'vendas',        label: 'Vendas',              group: 'Vendas',        paths: ['/vendas'] },
  { key: 'crediario',     label: 'Crediário',           group: 'Vendas',        paths: ['/crediario'] },
  { key: 'caixa',         label: 'Caixa',               group: 'Caixa',         paths: ['/caixa'] },
  { key: 'relatorio_caixa',label: 'Relatório de Caixa', group: 'Caixa',         paths: ['/relatorio-caixa'] },
  // Financeiro
  { key: 'contas_receber', label: 'Contas a Receber',   group: 'Financeiro',    paths: ['/contas-receber'] },
  { key: 'contas_pagar',   label: 'Contas a Pagar',     group: 'Financeiro',    paths: ['/contas-pagar'] },
  // Cadastros
  { key: 'clientes',      label: 'Clientes',            group: 'Cadastros',     paths: ['/clientes'] },
  { key: 'fichario',      label: 'Fichário',            group: 'Cadastros',     paths: ['/fichario'] },
  { key: 'produtos',      label: 'Produtos',            group: 'Cadastros',     paths: ['/produtos'] },
  { key: 'fornecedores',  label: 'Fornecedores',        group: 'Cadastros',     paths: ['/fornecedores'] },
  { key: 'funcionarios',  label: 'Funcionários',        group: 'Cadastros',     paths: ['/funcionarios'] },
  { key: 'filiais',       label: 'Filiais',             group: 'Cadastros',     paths: ['/filiais'] },
  // Estoque
  { key: 'estoque',       label: 'Controle de Estoque', group: 'Estoque',       paths: ['/estoque'] },
  { key: 'faltas',        label: 'Caderno de Faltas',   group: 'Estoque',       paths: ['/faltas'] },
  { key: 'balanco',       label: 'Balanço Loja Aberta', group: 'Estoque',       paths: ['/balanco'] },
  { key: 'validade',      label: 'Validade',            group: 'Estoque',       paths: ['/validade'] },
  { key: 'pedidos_compra',label: 'Pedidos de Compra',   group: 'Estoque',       paths: ['/pedidos-compra'] },
  { key: 'temperatura',   label: 'Temperatura',         group: 'Estoque',       paths: ['/temperatura'] },
  { key: 'demanda',       label: 'Demanda',             group: 'Estoque',       paths: ['/demanda'] },
  // Regulatório
  { key: 'sngpc',         label: 'SNGPC',               group: 'Regulatório',   paths: ['/sngpc'] },
  { key: 'nfe',           label: 'NF-e',                group: 'Regulatório',   paths: ['/nfe', '/notas-fiscais'] },
  { key: 'portal_drogaria',label: 'Portal da Drogaria', group: 'Regulatório',   paths: ['/portal-drogaria'] },
  { key: 'epharma',       label: 'Epharma',             group: 'Regulatório',   paths: ['/epharma'] },
  { key: 'farmacia_popular',label: 'Farmácia Popular',  group: 'Regulatório',   paths: ['/farmacia-popular'] },
  // Programas
  { key: 'fidelidade',    label: 'Fidelidade',          group: 'Programas',     paths: ['/fidelidade'] },
  { key: 'cashback',      label: 'Cashback',            group: 'Programas',     paths: ['/cashback'] },
  // Clínico
  { key: 'prescricoes',   label: 'Prescrições',         group: 'Clínico',       paths: ['/prescricoes'] },
  { key: 'manipulacao',   label: 'Manipulação',         group: 'Clínico',       paths: ['/manipulacao'] },
  { key: 'telemedicina',  label: 'Telemedicina',        group: 'Clínico',       paths: ['/telemedicina'] },
  { key: 'convenios',     label: 'Convênios',           group: 'Clínico',       paths: ['/convenios'] },
  // Equipe / RH
  { key: 'comissoes',     label: 'Comissões',           group: 'Equipe',        paths: ['/comissoes'] },
  { key: 'ponto',         label: 'Ponto',               group: 'Equipe',        paths: ['/ponto'] },
  // Operações
  { key: 'entregas',      label: 'Entregas',            group: 'Operações',     paths: ['/entregas'] },
  { key: 'logistica',     label: 'Logística Reversa',   group: 'Operações',     paths: ['/logistica-reversa'] },
  // Marketing
  { key: 'marketing',     label: 'Marketing',           group: 'Marketing',     paths: ['/marketing'] },
  { key: 'catalogo',      label: 'Catálogo',            group: 'Marketing',     paths: ['/catalogo'] },
  // Extras
  { key: 'relatorios',    label: 'Relatórios',          group: 'Relatórios',    paths: ['/relatorios'] },
  { key: 'entrada_mercadorias', label: 'Entrada de Mercadorias', group: 'Estoque', paths: ['/entrada-mercadorias'] },
  { key: 'importacao',    label: 'Importação de Dados', group: 'Extras',        paths: ['/importacao'] },
  { key: 'treinamento',   label: 'Treinamento',         group: 'Extras',        paths: ['/treinamento'] },
  { key: 'chatbot',       label: 'Chatbot',             group: 'Extras',        paths: ['/chatbot'] },
];

// Permissões padrão por perfil (fallback quando não há entrada no banco)
export const DEFAULT_ROLE_MODULES: Record<UserRole, string[]> = {
  admin: ALL_MODULES.map(m => m.key), // tudo
  manager: [
    'pdv','pre_vendas','consulta_preco','vendas','crediario','caixa','relatorio_caixa',
    'contas_receber','contas_pagar',
    'clientes','fichario','produtos','fornecedores','funcionarios','filiais',
    'estoque','faltas','balanco','validade','pedidos_compra','temperatura','demanda','entrada_mercadorias',
    'nfe','portal_drogaria','epharma','farmacia_popular',
    'fidelidade','cashback',
    'prescricoes','manipulacao','telemedicina','convenios',
    'comissoes','ponto','entregas','logistica',
    'marketing','catalogo','relatorios','chatbot',
  ],
  pharmacist: [
    'pdv','pre_vendas','consulta_preco','clientes','fichario','produtos',
    'estoque','faltas','balanco','validade','sngpc','nfe','entrada_mercadorias',
    'prescricoes','manipulacao','telemedicina',
    'ponto','chatbot',
  ],
  cashier: [
    'pdv','pre_vendas','consulta_preco','vendas','caixa','relatorio_caixa',
    'clientes','fichario','produtos','ponto','chatbot',
  ],
  deliverer: ['entregas','ponto'],
  user: ['pdv','pre_vendas','consulta_preco','clientes','fichario','produtos','vendas','ponto'],
};

// Grupos únicos para filtro na UI
export const MODULE_GROUPS = [...new Set(ALL_MODULES.map(m => m.group))];

// ---------------------------------------------------------------------------
// Tipo para permissões carregadas do banco
// ---------------------------------------------------------------------------
export type PermissionMap = Record<string, Record<string, boolean>>; // role -> module_key -> allowed

// ---------------------------------------------------------------------------
// Helpers de acesso (usados pelo RouteGuard e MainLayout)
// ---------------------------------------------------------------------------

// Cache em memória para evitar múltiplos fetches
let _permCache: PermissionMap | null = null;
let _permCacheTime = 0;
const CACHE_TTL = 60_000; // 1 minuto

export async function loadPermissions(supabase: unknown): Promise<PermissionMap> {
  const now = Date.now();
  if (_permCache && now - _permCacheTime < CACHE_TTL) return _permCache;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data } = await (supabase as any)
    .from('role_permissions')
    .select('role, module_key, allowed');

  const map: PermissionMap = {};
  (data || []).forEach((row: { role: string; module_key: string; allowed: boolean }) => {
    if (!map[row.role]) map[row.role] = {};
    map[row.role][row.module_key] = row.allowed;
  });

  _permCache = map;
  _permCacheTime = now;
  return map;
}

export function invalidatePermCache() {
  _permCache = null;
  _permCacheTime = 0;
}

export function canAccessModule(
  role: UserRole | undefined,
  moduleKey: string,
  permMap: PermissionMap
): boolean {
  if (!role) return false;
  if (role === 'admin') return true;

  // Se há entrada no banco para este role+module, usa ela
  if (permMap[role]?.[moduleKey] !== undefined) {
    return permMap[role][moduleKey];
  }
  // Fallback para o padrão estático
  return DEFAULT_ROLE_MODULES[role]?.includes(moduleKey) ?? false;
}

export function canAccessPath(
  role: UserRole | undefined,
  path: string,
  permMap: PermissionMap
): boolean {
  if (!role) return false;
  if (role === 'admin') return true;

  // Rotas sempre liberadas (Dashboard + login)
  const alwaysAllowed = ['/dashboard', '/login', '/perfis-acesso'];
  if (alwaysAllowed.some(p => path.startsWith(p))) return true;

  // Encontra módulo pelo path
  const mod = ALL_MODULES.find(m => m.paths.some(p => path.startsWith(p)));
  if (!mod) return true; // rota desconhecida: libera
  return canAccessModule(role, mod.key, permMap);
}

// ---------------------------------------------------------------------------
// Legados — mantidos para compatibilidade com MainLayout/SidebarContent
// ---------------------------------------------------------------------------
export function canAccess(role: UserRole | undefined, path: string): boolean {
  if (!role) return false;
  if (role === 'admin') return true;
  const mod = ALL_MODULES.find(m => m.paths.some(p => path.startsWith(p)));
  if (!mod) return true;
  return DEFAULT_ROLE_MODULES[role]?.includes(mod.key) ?? false;
}

export function canSeeGroup(role: UserRole | undefined, groupLabel: string): boolean {
  if (!role) return false;
  if (role === 'admin') return true;
  const keys = DEFAULT_ROLE_MODULES[role] ?? [];
  return ALL_MODULES.some(m => m.group === groupLabel && keys.includes(m.key));
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrador',
  manager: 'Gerente',
  pharmacist: 'Farmacêutico',
  cashier: 'Vendedor / Caixa',
  deliverer: 'Entregador',
  user: 'Usuário',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  admin: 'Acesso total ao sistema, incluindo configurações, relatórios e financeiro.',
  manager: 'Acesso a vendas, estoque, relatórios e cadastros. Sem configurações avançadas.',
  pharmacist: 'Acesso ao SNGPC, prescrições, manipulação e produtos controlados.',
  cashier: 'Acesso ao PDV, histórico de suas vendas e consulta de produtos.',
  deliverer: 'Acesso exclusivo ao módulo de entregas atribuídas.',
  user: 'Acesso básico ao PDV e consultas.',
};

export const ROLE_COLORS: Record<UserRole, string> = {
  admin: 'bg-destructive/10 text-destructive border-destructive/30',
  manager: 'bg-primary/10 text-primary border-primary/30',
  pharmacist: 'bg-accent/10 text-accent-foreground border-accent/30',
  cashier: 'bg-success/10 text-success border-success/30',
  deliverer: 'bg-warning/10 text-warning border-warning/30',
  user: 'bg-muted text-muted-foreground border-border',
};
