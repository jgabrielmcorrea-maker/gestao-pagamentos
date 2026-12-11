import { useEffect, useMemo, useState } from 'react';
import { Menu } from 'lucide-react';
import { differenceInCalendarDays, format, parseISO, startOfDay } from 'date-fns';
import AccessGate from './components/AccessGate';
import ChargeForm from './components/ChargeForm';
import ChargesTable from './components/ChargesTable';
import ClientsPage from './components/ClientsPage';
import Dashboard, { DashboardAlert } from './components/Dashboard';
import MonthlyReports from './components/MonthlyReports';
import PayablesPage from './components/PayablesPage';
import ProjectsPage from './components/ProjectsPage';
import SettingsPage from './components/SettingsPage';
import Sidebar, { AppView } from './components/Sidebar';
import { seedDemoWorkspace } from './demoData';
import { Config, WorkspaceMode } from './types';
import {
  accessStorage,
  chargesStorage,
  configStorage,
  expensesStorage,
  formatCurrency,
  formatDate,
  migrateLegacyClientsToProjects,
  updateAllStatuses,
  workspaceStorage,
} from './utils';

const viewTitles: Record<AppView, string> = {
  overview: 'Visão Geral',
  projects: 'Projetos & Sites',
  clients: 'Clientes Salvos',
  receivables: 'Contas a Receber',
  payables: 'Contas a Pagar',
  reports: 'Relatórios & DRE',
  settings: 'Configurações',
};

function App() {
  const [mode, setMode] = useState<WorkspaceMode>(() => workspaceStorage.getMode());
  const [authenticated, setAuthenticated] = useState(() => accessStorage.isAuthenticated());
  const [config, setConfig] = useState<Config>(() => configStorage.get());
  const [activeView, setActiveView] = useState<AppView>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [chargesRevision, setChargesRevision] = useState(0);
  const [clientsRevision, setClientsRevision] = useState(0);
  const [projectsRevision, setProjectsRevision] = useState(0);
  const [expensesRevision, setExpensesRevision] = useState(0);

  useEffect(() => {
    workspaceStorage.setMode(mode);
    setConfig(configStorage.get());
    if (migrateLegacyClientsToProjects()) {
      setProjectsRevision(previous => previous + 1);
    }
  }, [mode]);

  const handleChargesUpdate = () => setChargesRevision(previous => previous + 1);
  const handleClientsUpdate = () => setClientsRevision(previous => previous + 1);
  const handleProjectsUpdate = () => setProjectsRevision(previous => previous + 1);
  const handleExpensesUpdate = () => setExpensesRevision(previous => previous + 1);

  const dashboardData = useMemo(() => {
    const charges = updateAllStatuses(chargesStorage.get());
    const expenses = expensesStorage.get();
    const today = startOfDay(new Date());
    const currentMonth = format(today, 'yyyy-MM');
    const dueThisMonth = charges.filter(charge => charge.dueDate.slice(0, 7) === currentMonth);
    const forecastThisMonth = dueThisMonth.reduce((sum, charge) => sum + charge.value, 0);
    const overdueThisMonth = dueThisMonth
      .filter(charge => charge.status === 'overdue')
      .reduce((sum, charge) => sum + charge.value, 0);
    const totalReceived = charges
      .filter(charge => charge.status === 'paid')
      .reduce((sum, charge) => sum + charge.value, 0);
    const paidExpenses = expenses
      .filter(expense => expense.status === 'paid')
      .reduce((sum, expense) => sum + expense.amount, 0);
    const mrr = charges
      .filter(charge => charge.isRecurring && charge.dueDate.slice(0, 7) === currentMonth)
      .reduce((sum, charge) => sum + charge.value, 0);
    const alerts: DashboardAlert[] = [
      ...charges
        .filter(charge => charge.status !== 'paid' && isDueWithinWeek(charge.dueDate, today))
        .map(charge => ({
          id: `charge-${charge.id}`,
          title: `${charge.clientName} · ${formatCurrency(charge.value)}`,
          detail: `${charge.status === 'overdue' ? 'Atrasada' : 'Cobrança'} · ${formatDate(charge.dueDate)}`,
        })),
      ...expenses
        .filter(expense => expense.status === 'pending' && isDueWithinWeek(expense.dueDate, today))
        .map(expense => {
          const isOverdue = differenceInCalendarDays(startOfDay(parseISO(expense.dueDate)), today) < 0;
          return {
            id: `expense-${expense.id}`,
            title: `${expense.description} · ${formatCurrency(expense.amount)}`,
            detail: `${isOverdue ? 'Conta vencida' : 'Conta a pagar'} · ${formatDate(expense.dueDate)}`,
          };
        }),
    ].sort((a, b) => a.detail.localeCompare(b.detail));

    return {
      totalReceived,
      netProfit: totalReceived - paidExpenses,
      mrr,
      delinquencyRate: forecastThisMonth === 0 ? 0 : (overdueThisMonth / forecastThisMonth) * 100,
      alerts,
    };
  }, [chargesRevision, expensesRevision, mode]);

  const handleEnterDemo = () => {
    seedDemoWorkspace();
    accessStorage.setAuthenticated(false);
    setAuthenticated(false);
    setActiveView('overview');
    setMode('demo');
  };

  const handleAuthenticated = () => {
    setAuthenticated(true);
    setMode('real');
    setActiveView('overview');
  };

  const handleLogout = () => {
    accessStorage.setAuthenticated(false);
    setAuthenticated(false);
    if (mode === 'demo') {
      workspaceStorage.setMode('real');
      setMode('real');
    }
    setActiveView('overview');
  };

  const handleDataRestored = () => {
    handleChargesUpdate();
    handleClientsUpdate();
    handleProjectsUpdate();
    handleExpensesUpdate();
  };

  if (mode !== 'demo' && !authenticated) {
    return <AccessGate onAuthenticated={handleAuthenticated} onDemo={handleEnterDemo} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeView={activeView}
        mode={mode}
        mobileOpen={mobileMenuOpen}
        onNavigate={setActiveView}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
      />
      <div className="min-h-screen lg:ml-64">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <button type="button" onClick={() => setMobileMenuOpen(true)} aria-label="Abrir menu" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <p className="text-sm font-semibold text-slate-900">{viewTitles[activeView]}</p>
                <p className="hidden text-xs text-slate-500 sm:block">WebGestor Pro · Agência de sites</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {mode === 'demo' && <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">Demonstração</span>}
              <span className="hidden text-xs text-slate-500 sm:inline">Armazenamento local</span>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {activeView === 'overview' && (
            <section className="space-y-5">
              <div>
                <p className="text-sm font-medium text-blue-700">Visão executiva</p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Visão Geral</h1>
                <p className="mt-1 text-sm text-slate-500">Indicadores atualizados a partir das cobranças e despesas salvas.</p>
              </div>
              <Dashboard
                totalReceived={dashboardData.totalReceived}
                netProfit={dashboardData.netProfit}
                mrr={dashboardData.mrr}
                delinquencyRate={dashboardData.delinquencyRate}
                upcomingCount={dashboardData.alerts.length}
                alerts={dashboardData.alerts}
              />
            </section>
          )}

          {activeView === 'projects' && (
            <ProjectsPage projectsRevision={projectsRevision} clientsRevision={clientsRevision} onProjectsUpdate={handleProjectsUpdate} />
          )}
          {activeView === 'clients' && (
            <ClientsPage
              clientsRevision={clientsRevision}
              defaultMonthlyValue={config.defaultMonthlyValue}
              onClientsUpdate={handleClientsUpdate}
              onProjectsUpdate={handleProjectsUpdate}
            />
          )}
          {activeView === 'receivables' && (
            <section className="space-y-5">
              <div>
                <p className="text-sm font-medium text-blue-700">Financeiro</p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Contas a Receber</h2>
                <p className="mt-1 text-sm text-slate-500">Cadastre cobranças, acompanhe os recebimentos e renovações.</p>
              </div>
              <div className="grid gap-5 xl:grid-cols-[minmax(320px,0.8fr)_minmax(0,1.7fr)]">
                <ChargeForm
                  config={config}
                  onChargeCreated={handleChargesUpdate}
                  clientsRevision={clientsRevision}
                  onClientsUpdate={handleClientsUpdate}
                  onProjectsUpdate={handleProjectsUpdate}
                />
                <ChargesTable config={config} onChargesUpdate={handleChargesUpdate} chargesRevision={chargesRevision} />
              </div>
            </section>
          )}
          {activeView === 'payables' && <PayablesPage expensesRevision={expensesRevision} onExpensesUpdate={handleExpensesUpdate} />}
          {activeView === 'reports' && (
            <MonthlyReports
              chargesRevision={chargesRevision}
              clientsRevision={clientsRevision}
              expensesRevision={expensesRevision}
            />
          )}
          {activeView === 'settings' && (
            <SettingsPage
              config={config}
              mode={mode}
              onConfigChange={setConfig}
              onDataRestored={handleDataRestored}
            />
          )}
        </main>
      </div>
    </div>
  );
}

const isDueWithinWeek = (date: string, today: Date): boolean => {
  const daysUntilDue = differenceInCalendarDays(startOfDay(parseISO(date)), today);
  return daysUntilDue <= 7;
};

export default App;
