import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  LayoutDashboard,
  Building2,
  FileWarning,
  ClipboardCheck,
  ClipboardList,
  CalendarClock,
  CalendarDays,
  Clock,
  Wallet,
  FileText,
  FileBadge,
  Files,
  Lightbulb,
  HardDriveDownload,
  ListChecks,
  Scale,
  Calculator,
  Images,
  Package,
  CookingPot,
  BookOpen,
  GraduationCap,
  Biohazard,
  LogOut,
  Menu,
  ChevronDown,
  ChevronUp,
  Bell,
  Sun,
  MapPin,
  Sparkles,
  Search,
  X,
  LogIn,
} from 'lucide-react';
import {
  GLOBAL_SEARCH_TIPO_LABEL,
  type GlobalSearchResult,
} from '../utils/globalSearch';
import {
  NAV_ENTRADAS,
  NAV_MAIS_GRUPOS,
  entradaDeveAbrirPara,
  maisDeveAbrirPara,
  type EntradaNavId,
  type NavSection2B,
} from '../services/navLogic';

// O tipo mudou para services/navLogic.ts (§79, p/ a estrutura do menu
// ser testável sem React); re-exportado aqui p/ o App não mudar.
export type { NavSection2B };

interface LayoutProps {
  activeSection: NavSection2B;
  onNavigate: (section: NavSection2B) => void;
  mode: 'supabase' | 'demo';
  userEmail: string | null;
  urgentAlertsCount: number;
  exigenciasAlertCount?: number;
  revisoesPendentesCount?: number;
  /** Onda §59: nº de verificações de eficácia vencidas + vencendo em
   *  ≤ 3 dias — badge terracota no item Visitas, mesmo padrão dos
   *  demais contadores. */
  verificacoesAlertCount?: number;
  onSignOut: () => void;
  onSwitchToLogin?: () => void;
  /** Achado 20 — busca global (CONTRATO §4): sem estes dois, a lupa não
   *  aparece. onSearchGlobal recebe a query e devolve os resultados;
   *  onSelectGlobalResult navega ao resultado com contexto. */
  onSearchGlobal?: (query: string) => GlobalSearchResult[];
  onSelectGlobalResult?: (result: GlobalSearchResult) => void;
  /** Onda §63 — assistente/Anexe: sem esta prop, o botão flutuante
   *  não aparece e nada muda no Layout. */
  onOpenAssistente?: () => void;
  children: ReactNode;
}

/**
 * Navegação §79 evoluída na onda 4 (§99, consenso §96): 4 entradas
 * — Hoje / Clientes / Em Campo / Biblioteca — expansíveis, busca
 * global no topo do conteúdo e o resto atrás de "Mais". A ESTRUTURA
 * (quem vai onde, nada apagado, cada seção exatamente uma vez) vive
 * em services/navLogic.ts com teste; aqui ficam só rótulo e ícone
 * por seção/entrada. 'vencimentos' segue em Hoje: o App o
 * redireciona ao Calendário, mesma fonte (#1/#2).
 */
const NAV_ITENS: Record<
  NavSection2B,
  { label: string; icon: typeof LayoutDashboard }
> = {
  inicio: { label: 'Início', icon: LayoutDashboard },
  clientes: { label: 'Clientes', icon: Building2 },
  visitas: { label: 'Visitas', icon: ClipboardCheck },
  agenda: { label: 'Agenda', icon: CalendarDays },
  financeiro: { label: 'Financeiro', icon: Wallet },
  tempo: { label: 'Tempo', icon: Clock },
  calendario: { label: 'Calendário', icon: CalendarClock },
  vencimentos: { label: 'Vencimentos', icon: Bell },
  exigencias: { label: 'Exigências', icon: FileWarning },
  revisao: { label: 'A revisar', icon: ListChecks },
  documentos: { label: 'Documentos', icon: Files },
  modelos: { label: 'Modelos', icon: FileText },
  casos: { label: 'Casos', icon: Lightbulb },
  perigos: { label: 'Perigos', icon: Biohazard },
  arts: { label: 'ARTs', icon: FileBadge },
  pacs: { label: 'PACs', icon: ClipboardList },
  operacao: { label: 'Operação', icon: ClipboardCheck },
  auditorias: { label: 'Auditorias', icon: ClipboardList },
  produtos: { label: 'Produtos', icon: CookingPot },
  catalogo: { label: 'Catálogo padrão', icon: BookOpen },
  insumos: { label: 'Insumos', icon: Package },
  precificacao: { label: 'Precificação', icon: Calculator },
  portfolio: { label: 'Portfólio', icon: Images },
  legislacao: { label: 'Legislação', icon: Scale },
  treinamentos: { label: 'Treinamentos', icon: GraduationCap },
  backup: { label: 'Backup', icon: HardDriveDownload },
  'minha-semana': { label: 'Minha semana', icon: CalendarDays },
  'primeira-visita': { label: 'Primeira visita', icon: ClipboardCheck },
  'biblioteca-casos': { label: 'Biblioteca de casos', icon: BookOpen },
  comercial: { label: 'Comercial', icon: Wallet },
};

/** Ícone de cada uma das 4 entradas (§99). */
const ENTRADA_ICONES: Record<EntradaNavId, typeof LayoutDashboard> = {
  hoje: Sun,
  clientes: Building2,
  'em-campo': MapPin,
  biblioteca: BookOpen,
};

/**
 * Busca global (achado 20 — CONTRATO §4): clientes, anexos, visitas,
 * checklist e financeiro, sem acento. O resultado navega ao contexto —
 * a seleção é delegada ao App (onSelect), que conhece as rotas.
 * Variante 'conteudo' (auditoria de UX, #12): vive no topo da área
 * de conteúdo, em largura total, com contador de resultados e
 * subtítulos sem corte; 'sidebar' é a variante antiga, escura.
 */
function GlobalSearchBox({
  onSearch,
  onSelect,
  variante = 'sidebar',
}: {
  onSearch: (query: string) => GlobalSearchResult[];
  onSelect: (result: GlobalSearchResult) => void;
  variante?: 'sidebar' | 'conteudo';
}) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const searching = query.trim().length >= 2;
  const results = useMemo(
    () => (searching ? onSearch(query) : []),
    [query, searching, onSearch]
  );

  const choose = (result: GlobalSearchResult) => {
    onSelect(result);
    setQuery('');
    setOpen(false);
  };

  const escuro = variante === 'sidebar';

  return (
    <div className="relative">
      <Search className="w-4 h-4 text-[#CDA08C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
      <label htmlFor="busca-global" className="sr-only">
        Buscar em clientes, anexos, visitas, checklist e financeiro
      </label>
      <input
        id="busca-global"
        type="search"
        value={query}
        autoComplete="off"
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          // Atrasa o fechamento para o clique no resultado registrar
          // antes (o mousedown do botão previne o blur, este é o
          // reserva para teclado/Escape).
          window.setTimeout(() => setOpen(false), 150);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setQuery('');
            setOpen(false);
          } else if (e.key === 'Enter' && results.length > 0) {
            e.preventDefault();
            choose(results[0]);
          }
        }}
        placeholder="Buscar em tudo..."
        className={`w-full pl-9 pr-3 py-2 text-sm rounded-md focus:outline-none focus:border-[#CDA08C] ${
          escuro
            ? 'bg-[#2F5240] border border-[#4A7A60] text-[#FAF7F1] placeholder:text-[#E8D5CC]/60'
            : 'bg-[#FFFDF9] border border-[#CDA08C] text-[#1A1A18] placeholder:text-[#8C7B6E]'
        }`}
      />
      {open && searching && (
        <div className="absolute z-50 mt-1 w-full max-h-80 overflow-auto rounded-md bg-[#FFFDF9] border border-[#CDA08C] shadow-lg text-left">
          {results.length === 0 ? (
            <p className="px-3 py-2.5 text-xs text-[#8C7B6E]">
              Nenhum resultado para “{query.trim()}”.
            </p>
          ) : (
            <>
              {!escuro && (
                <p className="px-3 pt-2.5 pb-1 text-xs font-medium text-[#8C7B6E]">
                  {results.length}{' '}
                  {results.length === 1 ? 'resultado' : 'resultados'} para
                  “{query.trim()}”
                </p>
              )}
              <ul>
                {results.map((result) => (
                  <li key={result.id}>
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        choose(result);
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-[#EFE4D6] transition-colors"
                    >
                      <span className="block text-xs font-medium text-[#B07A63]">
                        {GLOBAL_SEARCH_TIPO_LABEL[result.tipo]}
                      </span>
                      <span className="block text-sm font-medium text-[#1A1A18] truncate">
                        {result.titulo}
                      </span>
                      <span
                        className={`block text-xs text-[#8C7B6E] ${
                          escuro ? 'truncate' : ''
                        }`}
                      >
                        {result.subtitulo}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function Layout({
  activeSection,
  onNavigate,
  mode,
  userEmail,
  urgentAlertsCount,
  exigenciasAlertCount = 0,
  revisoesPendentesCount = 0,
  verificacoesAlertCount = 0,
  onSignOut,
  onSwitchToLogin,
  onSearchGlobal,
  onSelectGlobalResult,
  onOpenAssistente,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // §79: "Mais" nasce fechado, mas abre sozinho quando a seção ativa
  // está dentro dele (busca global, link antigo) — a RT precisa ver
  // onde está. Fechar manualmente continua possível.
  const [maisAberto, setMaisAberto] = useState(() =>
    maisDeveAbrirPara(activeSection)
  );
  useEffect(() => {
    if (maisDeveAbrirPara(activeSection)) setMaisAberto(true);
  }, [activeSection]);
  // §99: a entrada da seção ativa nasce/abre expandida (busca
  // global, link antigo) — a RT precisa ver onde está. Fechar
  // manualmente continua possível.
  const [entradaAberta, setEntradaAberta] = useState<EntradaNavId | null>(
    () => entradaDeveAbrirPara(activeSection)
  );
  useEffect(() => {
    const entrada = entradaDeveAbrirPara(activeSection);
    if (entrada) setEntradaAberta(entrada);
  }, [activeSection]);

  // §99: alertas agregados por entrada fechada — nenhum alerta fica
  // escondido atrás do recolhimento (Hoje concentra vencimentos/
  // exigências/revisões; Em Campo, verificações de eficácia).
  const alertasDaEntrada: Record<EntradaNavId, number> = {
    hoje:
      urgentAlertsCount + exigenciasAlertCount + revisoesPendentesCount,
    clientes: 0,
    'em-campo': verificacoesAlertCount,
    biblioteca: 0,
  };

  const badgeDoItem = (id: NavSection2B) => {
    const badges: Partial<Record<NavSection2B, { n: number; rotulo: string }>> = {
      calendario: { n: urgentAlertsCount, rotulo: 'alertas de vencimento' },
      visitas: {
        n: verificacoesAlertCount,
        rotulo: 'verificações de eficácia vencidas ou vencendo',
      },
      exigencias: {
        n: exigenciasAlertCount,
        rotulo: 'exigências com prazo vencido ou vencendo',
      },
      revisao: {
        n: revisoesPendentesCount,
        rotulo: 'revisões de classificação pendentes',
      },
    };
    const badge = badges[id];
    if (!badge || badge.n <= 0) return null;
    return (
      <span
        aria-label={`${badge.n} ${badge.rotulo}`}
        className="text-xs tabular-nums px-1.5 py-0.5 rounded bg-[#B07A63] text-[#FAF7F1] font-medium"
      >
        {badge.n}
      </span>
    );
  };

  const renderNavItem = (id: NavSection2B) => {
    const item = NAV_ITENS[id];
    const Icon = item.icon;
    const isActive = activeSection === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => handleSelectNav(id)}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-md text-sm transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-[#2F5240] text-[#FAF7F1] font-semibold'
            : 'text-[#E8D5CC] hover:bg-[#2F5240]/60 hover:text-[#FAF7F1]'
        }`}
      >
        <span className="flex items-center gap-3">
          <Icon className="w-4 h-4 shrink-0 text-[#CDA08C]" />
          <span>{item.label}</span>
        </span>
        {badgeDoItem(id)}
      </button>
    );
  };

  const handleSelectNav = (section: NavSection2B) => {
    onNavigate(section);
    setMobileMenuOpen(false);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#1B3A2E] text-[#FAF7F1]">
      {/* Brand Lockup Header — compacto (auditoria de UX, #6): o
        cabeçalho alto roubava espaço dos 22 itens do menu. */}
      <div className="px-3 pt-3 pb-2 border-b border-[#2F5240] shrink-0">
        <div className="bg-[#FAF7F1] rounded-md p-2 flex flex-col items-center">
          <img
            src="/lockup.png"
            alt="Marcielly Borba Gazola — Médica Veterinária"
            className="w-28 h-auto object-contain"
          />
        </div>
        <div className="mt-2 text-center">
          <p className="text-sm font-semibold tracking-wide text-[#FAF7F1]">
            Por Trás do Alimento
          </p>
          <p className="text-xs text-[#E8D5CC] mt-0.5">
            Consultoria &amp; RT · CRMV-RS 25.629
          </p>
        </div>
      </div>

      {/* Navegação §99: 4 entradas expansíveis (Hoje/Clientes/Em
        Campo/Biblioteca) + "Mais" com o resto — nada apagado, toda
        rota acessível (estrutura testada em services/navLogic.ts).
        Tocar numa entrada fechada abre E vai para a casa dela;
        tocar na aberta recolhe. */}
      <nav
        aria-label="Navegação principal"
        className="flex-1 min-h-0 overflow-y-auto px-3 py-3 space-y-1"
      >
        {NAV_ENTRADAS.map((entrada) => {
          const IconeEntrada = ENTRADA_ICONES[entrada.id];
          const aberta = entradaAberta === entrada.id;
          const contemAtiva = entrada.itens.includes(activeSection);
          const alertas = alertasDaEntrada[entrada.id];
          return (
            <div key={entrada.id}>
              <button
                type="button"
                onClick={() => {
                  if (aberta) {
                    setEntradaAberta(null);
                  } else {
                    setEntradaAberta(entrada.id);
                    handleSelectNav(entrada.destino);
                  }
                }}
                aria-expanded={aberta}
                aria-controls={`nav-entrada-${entrada.id}`}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-md text-sm transition-colors whitespace-nowrap ${
                  contemAtiva
                    ? 'bg-[#2F5240] text-[#FAF7F1] font-semibold'
                    : 'text-[#E8D5CC] hover:bg-[#2F5240]/60 hover:text-[#FAF7F1]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <IconeEntrada className="w-4 h-4 shrink-0 text-[#CDA08C]" />
                  <span>{entrada.titulo}</span>
                </span>
                <span className="flex items-center gap-2">
                  {!aberta && alertas > 0 && (
                    <span
                      aria-label={`${alertas} alertas em ${entrada.titulo}`}
                      className="text-xs tabular-nums px-1.5 py-0.5 rounded bg-[#B07A63] text-[#FAF7F1] font-medium"
                    >
                      {alertas}
                    </span>
                  )}
                  {aberta ? (
                    <ChevronUp className="w-4 h-4 shrink-0 text-[#CDA08C]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0 text-[#CDA08C]" />
                  )}
                </span>
              </button>
              {aberta && (
                <div id={`nav-entrada-${entrada.id}`} className="ml-4 mt-1 space-y-1">
                  {entrada.itens.map(renderNavItem)}
                </div>
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => setMaisAberto((aberto) => !aberto)}
          aria-expanded={maisAberto}
          aria-controls="nav-mais"
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-md text-sm transition-colors whitespace-nowrap ${
            maisDeveAbrirPara(activeSection)
              ? 'bg-[#2F5240] text-[#FAF7F1] font-semibold'
              : 'text-[#E8D5CC] hover:bg-[#2F5240]/60 hover:text-[#FAF7F1]'
          }`}
        >
          <span className="flex items-center gap-3">
            {maisAberto ? (
              <ChevronUp className="w-4 h-4 shrink-0 text-[#CDA08C]" />
            ) : (
              <ChevronDown className="w-4 h-4 shrink-0 text-[#CDA08C]" />
            )}
            <span>Mais</span>
          </span>
        </button>

        {maisAberto && (
          <div id="nav-mais">
            {NAV_MAIS_GRUPOS.map((grupo) => (
              <div key={grupo.titulo}>
                <p className="px-3.5 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#CDA08C]/80">
                  {grupo.titulo}
                </p>
                {grupo.itens.map(renderNavItem)}
              </div>
            ))}
          </div>
        )}
      </nav>

      {/* Account / Session Footer — sempre visível no fim da barra lateral */}
      <div className="p-4 border-t border-[#2F5240] space-y-3 shrink-0">
        <div className="text-xs text-[#E8D5CC]/90">
          {mode === 'demo' ? (
            <p className="font-medium text-[#CDA08C]">
              Modo demonstração ativo · dados fictícios
            </p>
          ) : (
            <p className="truncate" title={userEmail ?? 'Sessão RT'}>
              {userEmail ?? 'RT autenticada'}
            </p>
          )}
          <p className="text-[#E8D5CC]/70 mt-0.5">Frederico Westphalen/RS</p>
        </div>

        {mode === 'demo' && onSwitchToLogin ? (
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#B07A63] text-xs text-[#FAF7F1] hover:bg-[#2F5240] transition-colors whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5 shrink-0" />
            <span>Acessar conta Supabase</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#2F5240] text-xs text-[#E8D5CC] hover:bg-[#2F5240] hover:text-[#FAF7F1] transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>Sair da conta</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAF7F1] text-[#1A1A18]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1A1A18]/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-xl overflow-y-auto flex flex-col">
            {/* Barra do menu — o X fica DENTRO do painel, em fluxo
              (auditoria de UX, #15), não absoluto sobre o conteúdo. */}
            <div className="flex items-center justify-between px-4 py-3 bg-[#1B3A2E] text-[#FAF7F1] border-b border-[#2F5240] shrink-0">
              <span className="text-sm font-semibold tracking-wide">Menu</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu"
                title="Fechar menu"
                className="p-2 -mr-2 rounded-md text-[#FAF7F1] hover:bg-[#2F5240]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 min-h-0 flex flex-col">
              {renderSidebarContent()}
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Header (<= 60px) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#1B3A2E] text-[#FAF7F1] px-4 flex items-center justify-between gap-3 border-b border-[#2F5240]">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Abrir menu de navegação"
            title="Abrir menu de navegação"
            className="p-2 -ml-2 rounded-md text-[#FAF7F1] hover:bg-[#2F5240]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-base font-semibold tracking-wide truncate">
            Por Trás do Alimento
          </span>
          <div className="flex justify-end">
            {urgentAlertsCount > 0 && (
              <button
                type="button"
                onClick={() => handleSelectNav('calendario')}
                aria-label={`${urgentAlertsCount} vencimentos — abrir Calendário`}
                className="px-2 py-0.5 text-xs tabular-nums rounded bg-[#B07A63] text-[#FAF7F1] whitespace-nowrap"
              >
                {urgentAlertsCount}{' '}
                {urgentAlertsCount === 1 ? 'vencimento' : 'vencimentos'}
              </button>
            )}
          </div>
        </header>

        {/* §98 — banner FIXO do ambiente demo (sticky): sempre visível
            ao rolar; importação de dado real é bloqueada no demo
            (trava em prontidaoLogic/BackupPage). */}
        {mode === 'demo' && (
          <div
            role="alert"
            className="sticky top-14 lg:top-0 z-20 bg-[#EFE4D6] border-b border-[#CDA08C] px-4 sm:px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1A1A18]"
          >
            <p>
              <strong className="text-[#1B3A2E]">
                Ambiente demo — dados fictícios:
              </strong>{' '}
              dados locais para avaliação de layout e fluxos. Importação
              de backup real bloqueada neste ambiente.
            </p>
            {onSwitchToLogin && (
              <button
                type="button"
                onClick={onSwitchToLogin}
                className="text-[#1B3A2E] underline underline-offset-4 hover:text-[#B07A63] font-medium whitespace-nowrap shrink-0"
              >
                Entrar com conta Supabase
              </button>
            )}
          </div>
        )}

        {/* Busca global no topo da área de conteúdo (auditoria de UX,
          #12): largura total, com contador de resultados e subtítulos
          sem corte — na barra lateral o campo era estreito e os
          resultados cortavam. */}
        {onSearchGlobal && onSelectGlobalResult && (
          <div className="w-full max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-5">
            <GlobalSearchBox
              variante="conteudo"
              onSearch={onSearchGlobal}
              onSelect={(result) => {
                onSelectGlobalResult(result);
                setMobileMenuOpen(false);
              }}
            />
          </div>
        )}

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>

      {/* Onda §63 — acesso ao assistente de qualquer tela. z-30 fica
          abaixo do painel (z-40) e dos modais (z-50). */}
      {onOpenAssistente && (
        <button
          type="button"
          onClick={onOpenAssistente}
          aria-label="Abrir assistente"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-30 inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold rounded-full bg-[#1B3A2E] text-[#FAF7F1] shadow-lg border border-[#2F5240] hover:bg-[#2F5240] transition-colors"
        >
          <Sparkles className="w-4 h-4 text-[#CDA08C]" />
          <span>Assistente</span>
        </button>
      )}
    </div>
  );
}
