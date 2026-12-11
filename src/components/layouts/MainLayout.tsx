import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  LayoutDashboard, ShoppingCart, Users, Package, Truck, FileText,
  Star, CreditCard, Pill, Stethoscope, ClipboardList, Clock,
  MapPin, Megaphone, Globe, RefreshCw, GraduationCap, MessageSquare,
  BarChart3, Settings, ChevronDown, ChevronRight, Menu, FlaskConical,
  Thermometer, TrendingUp, TrendingDown, Shield, Banknote, Building2, LogOut, User,
  Activity, Receipt, HeartPulse, ScrollText, ShoppingBag, Heart, KeyRound,
  UploadCloud, LockOpen, PackagePlus, Copy, Check, Monitor,
  Landmark, Search, BookOpen, Scale, Wallet, ClipboardX,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { canSeeGroup, ROLE_LABELS } from '@/lib/permissions';
import type { UserRole } from '@/types';

interface NavItem {
  label: string;
  path?: string;
  icon: React.ComponentType<{ className?: string }>;
  children?: NavItem[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'PDV / Caixa', path: '/pdv', icon: ShoppingCart },
  { label: 'Pré-Vendas', path: '/pre-vendas', icon: ShoppingBag },
  {
    label: 'Cadastros', icon: Users,
    children: [
      { label: 'Clientes', path: '/clientes', icon: Users },
      { label: 'Fichário', path: '/fichario', icon: BookOpen },
      { label: 'Produtos', path: '/produtos', icon: Package },
      { label: 'Grupos de Produtos', path: '/grupos-produtos', icon: Package },
      { label: 'Fornecedores', path: '/fornecedores', icon: Truck },
      { label: 'Funcionários', path: '/funcionarios', icon: User },
      { label: 'Filiais', path: '/filiais', icon: Building2 },
    ]
  },
  {
    label: 'Vendas', icon: Receipt,
    children: [
      { label: 'Histórico', path: '/vendas', icon: FileText },
      { label: 'Crediário', path: '/crediario', icon: CreditCard },
      { label: 'Delivery', path: '/entregas', icon: Truck },
    ]
  },
  {
    label: 'Caixa', icon: Banknote,
    children: [
      { label: 'Abertura / Fechamento', path: '/caixa', icon: LockOpen },
      { label: 'Relatório de Caixa', path: '/relatorio-caixa', icon: Wallet },
    ]
  },
  {
    label: 'Financeiro', icon: TrendingUp,
    children: [
      { label: 'Contas a Receber', path: '/contas-receber', icon: TrendingUp },
      { label: 'Contas a Pagar', path: '/contas-pagar', icon: TrendingDown },
    ]
  },
  {
    label: 'Estoque', icon: Package,
    children: [
      { label: 'Controle', path: '/estoque', icon: Package },
      { label: 'Consulta de Preço', path: '/consulta-preco', icon: Search },
      { label: 'Caderno de Faltas', path: '/faltas', icon: ClipboardX },
      { label: 'Balanço Loja Aberta', path: '/balanco', icon: Scale },
      { label: 'Entrada de Mercadorias', path: '/entrada-mercadorias', icon: PackagePlus },
      { label: 'Validade', path: '/validade', icon: Clock },
      { label: 'Pedidos de Compra', path: '/pedidos-compra', icon: ClipboardList },
      { label: 'Temperatura', path: '/temperatura', icon: Thermometer },
      { label: 'Assistente de Pedidos', path: '/demanda', icon: TrendingUp },
    ]
  },
  {
    label: 'Regulatório', icon: Shield,
    children: [
      { label: 'SNGPC', path: '/sngpc', icon: Shield },
      { label: 'Notas Fiscais', path: '/nfe', icon: Receipt },
      { label: 'Prescrições', path: '/prescricoes', icon: ScrollText },
      { label: 'Portal da Drogaria', path: '/portal-drogaria', icon: ShoppingBag },
      { label: 'Epharma', path: '/epharma', icon: Pill },
      { label: 'Farmácia Popular', path: '/farmacia-popular', icon: Heart },
      { label: 'Tributação 2027', path: '/tributacao', icon: Landmark },
    ]
  },
  {
    label: 'Programas', icon: Star,
    children: [
      { label: 'Fidelidade', path: '/fidelidade', icon: Star },
      { label: 'Cashback', path: '/cashback', icon: Banknote },
    ]
  },
  {
    label: 'Clínico', icon: HeartPulse,
    children: [
      { label: 'Manipulação', path: '/manipulacao', icon: FlaskConical },
      { label: 'Telemedicina', path: '/telemedicina', icon: Stethoscope },
      { label: 'Convênios', path: '/convenios', icon: Activity },
    ]
  },
  {
    label: 'Operações', icon: Activity,
    children: [
      { label: 'Entregas', path: '/entregas', icon: MapPin },
      { label: 'Agendamentos', path: '/catalogo', icon: Clock },
      { label: 'Comissões', path: '/comissoes', icon: Banknote },
      { label: 'Ponto', path: '/ponto', icon: Clock },
      { label: 'Logística Reversa', path: '/logistica-reversa', icon: RefreshCw },
    ]
  },
  {
    label: 'Marketing', icon: Megaphone,
    children: [
      { label: 'Campanhas', path: '/marketing', icon: Megaphone },
      { label: 'Catálogo Online', path: '/catalogo', icon: Globe },
    ]
  },
  {
    label: 'Equipe', icon: GraduationCap,
    children: [
      { label: 'Treinamentos', path: '/treinamento', icon: GraduationCap },
    ]
  },
  { label: 'Chatbot', path: '/chatbot', icon: MessageSquare },
  { label: 'Importação', path: '/importacao', icon: UploadCloud },
  { label: 'Relatórios', path: '/relatorios', icon: BarChart3 },
  { label: 'Configurações', path: '/configuracoes', icon: Settings },
  { label: 'Perfis de Acesso', path: '/perfis-acesso', icon: KeyRound },
];

function NavLink({ item, collapsed, onNavigate }: { item: NavItem; collapsed: boolean; onNavigate?: () => void }) {
  const location = useLocation();
  const [open, setOpen] = useState(() => {
    if (item.children) {
      return item.children.some(c => c.path === location.pathname);
    }
    return false;
  });

  const isActive = item.path === location.pathname;
  const hasActiveChild = item.children?.some(c => c.path === location.pathname);

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setOpen(o => !o)}
          className={cn(
            'w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
            hasActiveChild
              ? 'bg-sidebar-accent text-sidebar-accent-foreground'
              : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
            collapsed && 'justify-center px-2'
          )}
        >
          <item.icon className="w-4 h-4 shrink-0" />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              {open ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
            </>
          )}
        </button>
        {!collapsed && open && (
          <div className="ml-4 mt-0.5 space-y-0.5 border-l border-sidebar-border pl-2">
            {item.children.map(child => (
              <NavLink key={child.path} item={child} collapsed={false} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <Link
      to={item.path!}
      onClick={onNavigate}
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
        isActive
          ? 'bg-sidebar-primary text-sidebar-primary-foreground'
          : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
        collapsed && 'justify-center px-2'
      )}
    >
      <item.icon className="w-4 h-4 shrink-0" />
      {!collapsed && <span>{item.label}</span>}
    </Link>
  );
}

function SidebarContent({ collapsed, onNavigate, role }: { collapsed: boolean; onNavigate?: () => void; role?: UserRole }) {
  const visibleItems = navItems.filter(item => canSeeGroup(role, item.label));
  return (
    <div className="flex flex-col h-full bg-sidebar sidebar-gradient">
      {/* Logo */}
      <div className={cn(
        'flex items-center gap-3 px-4 py-4 border-b border-sidebar-border shrink-0',
        collapsed && 'justify-center px-2'
      )}>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-gradient-to-br from-primary to-secondary shadow-md">
          <FlaskConical className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="text-sm font-bold text-sidebar-foreground truncate">FarmaGestão</p>
            <p className="text-[10px] text-sidebar-foreground/50 truncate uppercase tracking-widest">Sistema de Farmácia</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
        {visibleItems.map((item, i) => (
          <NavLink key={i} item={item} collapsed={collapsed} onNavigate={onNavigate} />
        ))}
      </nav>
    </div>
  );
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [copiedIp, setCopiedIp] = useState(false);

  const handleCopyOrigin = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedIp(true);
      toast.success('Endereço copiado! Abra nos terminais Caixa/Balcão.');
      setTimeout(() => setCopiedIp(false), 2000);
    } catch {
      toast.error('Não foi possível copiar. Selecione o endereço manualmente.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      {/* Desktop Sidebar */}
      <aside className={cn(
        'hidden lg:flex flex-col shrink-0 border-r border-sidebar-border transition-all duration-200',
        collapsed ? 'w-14' : 'w-60'
      )}>
        <SidebarContent collapsed={collapsed} role={profile?.role as UserRole} />
        <button
          onClick={() => setCollapsed(c => !c)}
          className="p-2 flex items-center justify-center border-t border-sidebar-border text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent transition-colors shrink-0"
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4 rotate-90" />}
        </button>
      </aside>

      {/* Main content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-14 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/80 flex items-center px-3 md:px-5 gap-3 shrink-0 shadow-sm">
          {/* Mobile menu */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden h-9 w-9">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-64 bg-sidebar border-sidebar-border">
              <SidebarContent collapsed={false} onNavigate={() => setMobileOpen(false)} role={profile?.role as UserRole} />
            </SheetContent>
          </Sheet>

          {/* Brand name on mobile (when sidebar hidden) */}
          <span className="lg:hidden text-sm font-bold text-primary truncate">FarmaGestão</span>

          <div className="flex-1 min-w-0" />

          {/* Status badge */}
          <Badge className="hidden md:flex gap-1 text-xs bg-success/10 text-success border-success/30 border">
            <Activity className="w-3 h-3" />
            <span>Sistema Ativo</span>
          </Badge>

          {/* Terminal access badge */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="hidden md:flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                title="Endereço para abrir o sistema nos terminais da rede local"
              >
                <Monitor className="w-3 h-3" />
                <span>Acesso Terminais (IP)</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">
                Acesse este endereço nos terminais Caixa/Balcão da rede local
              </DropdownMenuLabel>
              <div className="px-2 pb-2">
                <div className="flex items-center gap-2 rounded-md border border-border bg-muted/50 px-2 py-1.5">
                  <code className="min-w-0 flex-1 truncate font-mono text-xs">
                    {window.location.origin}
                  </code>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={handleCopyOrigin}
                    title="Copiar endereço"
                  >
                    {copiedIp ? (
                      <Check className="h-3.5 w-3.5 text-success" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </Button>
                </div>
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2 text-sm h-9 px-2 md:px-3">
                <div className="w-7 h-7 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-white" />
                </div>
                <span className="hidden md:block max-w-[120px] truncate">
                  {profile?.full_name || profile?.email?.split('@')[0] || 'Usuário'}
                </span>
                <ChevronDown className="w-3 h-3 hidden md:block shrink-0" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="pb-0">
                <p className="text-sm font-medium truncate">{profile?.full_name || 'Usuário'}</p>
                <p className="text-xs text-muted-foreground font-normal mt-0.5">
                  {profile?.role ? ROLE_LABELS[profile.role as UserRole] : 'Sem perfil'}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {profile?.role === 'admin' && (
                <DropdownMenuItem onClick={() => navigate('/perfis-acesso')}>
                  <KeyRound className="w-4 h-4 mr-2" /> Perfis de Acesso
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => navigate('/configuracoes')}>
                <Settings className="w-4 h-4 mr-2" /> Configurações
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleSignOut} className="text-destructive">
                <LogOut className="w-4 h-4 mr-2" /> Sair
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-3 md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
