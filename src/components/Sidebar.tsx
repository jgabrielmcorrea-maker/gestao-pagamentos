import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { WorkspaceMode } from '../types';

export type AppView = 'overview' | 'projects' | 'clients' | 'receivables' | 'payables' | 'reports' | 'settings';

interface SidebarProps {
  activeView: AppView;
  mode: WorkspaceMode;
  mobileOpen: boolean;
  onNavigate: (view: AppView) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

const groups: { label: string; items: { id: AppView; label: string; icon: typeof LayoutDashboard }[] }[] = [
  { label: 'Visão geral', items: [{ id: 'overview', label: 'Visão Geral', icon: LayoutDashboard }] },
  {
    label: 'Operação',
    items: [
      { id: 'projects', label: 'Projetos & Sites', icon: BriefcaseBusiness },
      { id: 'clients', label: 'Clientes Salvos', icon: Building2 },
    ],
  },
  {
    label: 'Financeiro',
    items: [
      { id: 'receivables', label: 'Contas a Receber', icon: CreditCard },
      { id: 'payables', label: 'Contas a Pagar', icon: Wallet },
      { id: 'reports', label: 'Relatórios & DRE', icon: BarChart3 },
    ],
  },
  { label: 'Sistema', items: [{ id: 'settings', label: 'Configurações', icon: Settings }] },
];

export default function Sidebar({
  activeView,
  mode,
  mobileOpen,
  onNavigate,
  onCloseMobile,
  onLogout,
}: SidebarProps) {
  const content = (
    <>
      <div className="flex items-center gap-3 px-5 py-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">W</span>
        <div>
          <p className="font-bold tracking-tight text-white">WebGestor Pro</p>
          <p className="text-xs text-slate-400">Agência de sites</p>
        </div>
      </div>
      {mode === 'demo' && (
        <div className="mx-4 mb-3 rounded-lg border border-blue-400/20 bg-blue-500/10 px-3 py-2 text-xs font-medium text-blue-200">
          Modo demonstração
        </div>
      )}
      <nav aria-label="Navegação principal" className="flex-1 space-y-6 overflow-y-auto px-3 pb-5">
        {groups.map(group => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{group.label}</p>
            <div className="space-y-1">
              {group.items.map(item => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onCloseMobile();
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                      active ? 'bg-blue-600 font-semibold text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon aria-hidden="true" className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-slate-800 p-3">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          <LogOut aria-hidden="true" className="h-4 w-4" />
          {mode === 'demo' ? 'Sair da demonstração' : 'Sair'}
        </button>
      </div>
    </>
  );

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-slate-950 lg:flex">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu principal">
          <button type="button" className="absolute inset-0 bg-slate-950/60" aria-label="Fechar menu" onClick={onCloseMobile} />
          <aside className="relative flex w-72 max-w-[85vw] flex-col bg-slate-950 shadow-xl">
            <button type="button" onClick={onCloseMobile} aria-label="Fechar menu" className="absolute right-3 top-4 z-10 rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-white">
              <X className="h-4 w-4" />
            </button>
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
