import { AlertCircle, Bell, DollarSign, TrendingUp, Wallet } from 'lucide-react';
import { formatCurrency } from '../utils';

export interface DashboardAlert {
  id: string;
  title: string;
  detail: string;
}

interface DashboardProps {
  totalReceived: number;
  netProfit: number;
  mrr: number;
  delinquencyRate: number;
  upcomingCount: number;
  alerts: DashboardAlert[];
}

export default function Dashboard({
  totalReceived,
  netProfit,
  mrr,
  delinquencyRate,
  upcomingCount,
  alerts,
}: DashboardProps) {
  const cards = [
    { title: 'Faturamento recebido', value: formatCurrency(totalReceived), icon: DollarSign, color: 'bg-emerald-500' },
    { title: 'Lucro líquido', value: formatCurrency(netProfit), icon: Wallet, color: 'bg-violet-500' },
    { title: 'MRR previsto', value: formatCurrency(mrr), icon: TrendingUp, color: 'bg-blue-600' },
    { title: 'Inadimplência', value: `${delinquencyRate.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`, icon: AlertCircle, color: 'bg-rose-500' },
    { title: 'Alertas de vencimento', value: String(upcomingCount), icon: Bell, color: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {cards.map(card => {
          const Icon = card.icon;
          return (
            <article key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-500">{card.title}</p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">{card.value}</p>
                </div>
                <span className={`${card.color} rounded-xl p-3 text-white`}>
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
              </div>
            </article>
          );
        })}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h2 className="font-semibold text-slate-900">Alertas de vencimento</h2>
          <p className="mt-1 text-sm text-slate-500">Cobranças e contas a pagar vencidas ou com vencimento nos próximos 7 dias.</p>
        </div>
        {alerts.length === 0 ? (
          <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">Nenhum vencimento próximo.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {alerts.slice(0, 6).map(alert => (
              <li key={alert.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="font-medium text-slate-800">{alert.title}</span>
                <span className="text-sm text-slate-500">{alert.detail}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
