import { useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { format } from 'date-fns';
import { Charge, Client, STATUS_LABELS } from '../types';
import {
  chargesStorage,
  clientsStorage,
  formatCurrency,
  formatDate,
  formatWhatsApp,
  updateAllStatuses,
} from '../utils';
import { buildMonthlyReport, getEffectivePaymentDate } from '../reporting';

interface MonthlyReportsProps {
  chargesRevision: number;
  clientsRevision: number;
}

const formatCsvAmount = (value: number): string => {
  return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

const csvCell = (value: string | number): string => {
  const text = String(value);
  const excelSafeText = typeof value === 'string' && /^[\t\r ]*[=+\-@]/.test(text)
    ? `'${text}`
    : text;
  return `"${excelSafeText.replace(/"/g, '""')}"`;
};

const getChargeType = (charge: Charge): string => {
  if (charge.billingType === 'project') {
    return charge.isRecurring ? 'Mensalidade de projeto' : 'Taxa fixa / implantação';
  }
  return charge.billingType === 'monthly' ? 'Mensalidade' : 'Cobrança avulsa';
};

const formatRate = (rate: number): string => {
  return `${rate.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
};

export default function MonthlyReports({ chargesRevision, clientsRevision }: MonthlyReportsProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => format(new Date(), 'yyyy-MM'));
  const [charges, setCharges] = useState<Charge[]>(() => updateAllStatuses(chargesStorage.get()));
  const [clients, setClients] = useState<Client[]>(() => clientsStorage.get());

  useEffect(() => {
    setCharges(updateAllStatuses(chargesStorage.get()));
  }, [chargesRevision]);

  useEffect(() => {
    setClients(clientsStorage.get());
  }, [clientsRevision]);

  const report = useMemo(
    () => buildMonthlyReport(charges, clients, selectedMonth),
    [charges, clients, selectedMonth],
  );

  const handleExport = () => {
    const rows: (string | number)[][] = [
      ['Relatório de Fechamento Mensal', report.monthLabel],
      [],
      ['Indicador', 'Valor'],
      ['Faturamento bruto realizado', formatCsvAmount(report.grossRevenue)],
      ['Faturamento previsto total', formatCsvAmount(report.forecastRevenue)],
      ['Receita de novos projetos / implantação', formatCsvAmount(report.projectRevenue)],
      ['Receita recorrente recebida', formatCsvAmount(report.recurringRevenue)],
      ['Novos clientes fechados', report.newClientsClosed],
      ['Ticket médio por cliente', formatCsvAmount(report.averageTicket)],
      ['Taxa de inadimplência', formatRate(report.delinquencyRate)],
      ['Valor atrasado', formatCsvAmount(report.overdueRevenue)],
      ['Clientes pagantes', report.payingClients],
      ['Observação', '* indica que o vencimento foi usado como data de baixa de um registro antigo sem paidAt.'],
      [],
      ['Novos clientes fechados'],
      [
        'Data do fechamento',
        'Cliente',
        'WhatsApp',
        'Projeto/Site',
        'Taxa fixa',
        'Status da taxa fixa',
        'Mensalidade futura',
        'Vencimento da primeira mensalidade',
      ],
      ...report.newClients.map(client => [
        formatDate(client.closedAt),
        client.clientName,
        client.whatsapp,
        client.project,
        formatCsvAmount(client.entryAmount),
        STATUS_LABELS[client.entryStatus],
        formatCsvAmount(client.monthlyAmount),
        formatDate(client.firstMonthlyDueDate),
      ]),
      [],
      ['Extrato da competência (vencimentos do mês e pagamentos baixados no mês)'],
      ['Vencimento', 'Baixada em (* = fallback para vencimento)', 'Cliente', 'WhatsApp', 'Tipo', 'Descrição', 'Valor', 'Status'],
      ...report.ledger.map(charge => {
        const effectivePaymentDate = getEffectivePaymentDate(charge);
        return [
          formatDate(charge.dueDate),
          effectivePaymentDate
            ? `${formatDate(effectivePaymentDate)}${charge.paidAt ? '' : '*'}`
            : '',
          charge.clientName,
          formatWhatsApp(charge.whatsapp),
          getChargeType(charge),
          charge.description,
          formatCsvAmount(charge.value),
          STATUS_LABELS[charge.status],
        ];
      }),
    ];

    const csv = `\uFEFF${rows.map(row => row.map(csvCell).join(';')).join('\r\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `fechamento-mensal-${selectedMonth}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const maxRevenue = Math.max(...report.revenueByMonth.map(item => item.amount), 0);
  const metrics = [
    {
      title: 'Faturamento Bruto Realizado',
      value: formatCurrency(report.grossRevenue),
      help: 'Pagamentos baixados na competência, pela data da baixa.',
    },
    {
      title: 'Faturamento Previsto Total',
      value: formatCurrency(report.forecastRevenue),
      help: 'Soma de cobranças com vencimento no mês, em qualquer status.',
    },
    {
      title: 'Novos Projetos / Implantação',
      value: formatCurrency(report.projectRevenue),
      help: 'Taxas fixas de projetos pagas na competência.',
    },
    {
      title: 'Receita Recorrente',
      value: formatCurrency(report.recurringRevenue),
      help: 'Mensalidades baixadas na competência.',
    },
    {
      title: 'Novos Clientes Fechados',
      value: String(report.newClientsClosed),
      help: 'Clientes distintos pelo WhatsApp cujo primeiro projeto foi criado no mês.',
    },
    {
      title: 'Ticket Médio por Cliente',
      value: formatCurrency(report.averageTicket),
      help: `Faturamento realizado ÷ ${report.payingClients} cliente(s) pagante(s).`,
    },
    {
      title: 'Taxa de Inadimplência',
      value: formatRate(report.delinquencyRate),
      help: 'Valor atrasado com vencimento no mês ÷ faturamento previsto do mês.',
    },
  ];

  return (
    <section className="mb-8 space-y-6" aria-labelledby="monthly-report-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="monthly-report-title" className="text-xl font-semibold text-gray-900">
            Fechamento Mensal e Relatórios Administrativos
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Competência: {report.monthLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="report-month" className="mb-1 block text-sm font-medium text-gray-700">
              Mês / ano
            </label>
            <input
              id="report-month"
              type="month"
              value={selectedMonth}
              onChange={event => {
                if (/^\d{4}-(0[1-9]|1[0-2])$/.test(event.target.value)) {
                  setSelectedMonth(event.target.value);
                }
              }}
              className="rounded-md border border-gray-300 bg-white px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            type="button"
            onClick={handleExport}
            className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700"
          >
            <Download className="h-4 w-4" />
            Exportar Relatório (CSV)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(metric => (
          <article key={metric.title} className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-medium text-gray-700">{metric.title}</h3>
            <p className="mt-2 text-2xl font-bold text-gray-900">{metric.value}</p>
            <p className="mt-2 text-xs leading-5 text-gray-500">{metric.help}</p>
          </article>
        ))}
      </div>

      <p className="text-xs text-gray-500">
        Cobranças pagas antigas sem data de baixa registrada usam a data de vencimento como referência para a receita realizada.
      </p>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900">Novos Clientes Fechados</h3>
          <p className="mt-1 text-sm text-gray-500">
            Fechamento pela data de criação do primeiro projeto registrado para cada cliente.
          </p>
          {report.newClients.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">Nenhum novo cliente nesta competência.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-3 py-2">Fechamento</th>
                    <th className="px-3 py-2">Cliente / projeto</th>
                    <th className="px-3 py-2">Entrada</th>
                    <th className="px-3 py-2">Mensalidade futura</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {report.newClients.map(client => (
                    <tr key={client.id}>
                      <td className="whitespace-nowrap px-3 py-3">{formatDate(client.closedAt)}</td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-gray-900">{client.clientName}</div>
                        <div className="text-xs text-gray-500">{client.project}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div>{formatCurrency(client.entryAmount)}</div>
                        <div className="text-xs text-gray-500">{STATUS_LABELS[client.entryStatus]}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <div>{formatCurrency(client.monthlyAmount)} / mês</div>
                        <div className="text-xs text-gray-500">
                          1º vencimento: {formatDate(client.firstMonthlyDueDate)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900">Faturamento dos Últimos Seis Meses</h3>
          <p className="mt-1 text-sm text-gray-500">
            Receita realizada por data da baixa, incluindo {report.monthLabel}.
          </p>
          <div
            role="img"
            aria-label={`Faturamento realizado nos últimos seis meses até ${report.monthLabel}`}
            className="mt-5 grid h-52 grid-cols-6 items-end gap-2 border-b border-gray-200 pb-2 sm:gap-4"
          >
            {report.revenueByMonth.map(item => {
              const height = maxRevenue === 0 ? 0 : Math.max((item.amount / maxRevenue) * 100, item.amount > 0 ? 3 : 0);
              const compactAmount = new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
                notation: 'compact',
                maximumFractionDigits: 1,
              }).format(item.amount);
              return (
                <div key={item.month} className="flex h-full min-w-0 flex-col items-center justify-end gap-2">
                  <span className="text-center text-[10px] text-gray-600 sm:text-xs">{compactAmount}</span>
                  <div
                    className="flex h-32 w-full items-end rounded-t bg-gray-100"
                    title={`${item.label}: ${formatCurrency(item.amount)}`}
                  >
                    <div
                      className="w-full rounded-t bg-blue-600 transition-all"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="whitespace-nowrap text-[10px] text-gray-500 sm:text-xs">{item.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900">Extrato de Entradas e Mensalidades</h3>
        <p className="mt-1 text-sm text-gray-500">
          Inclui cobranças com vencimento na competência e cobranças baixadas nela.
        </p>
        {report.ledger.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">Nenhuma movimentação nesta competência.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Vencimento</th>
                  <th className="px-3 py-2">Cliente</th>
                  <th className="px-3 py-2">Tipo</th>
                  <th className="px-3 py-2">Descrição</th>
                  <th className="px-3 py-2">Valor</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Baixada em</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {report.ledger.map(charge => {
                  const paidDate = getEffectivePaymentDate(charge);
                  return (
                    <tr key={charge.id}>
                      <td className="whitespace-nowrap px-3 py-3">{formatDate(charge.dueDate)}</td>
                      <td className="px-3 py-3">
                        <div className="font-medium text-gray-900">{charge.clientName}</div>
                        <div className="text-xs text-gray-500">{formatWhatsApp(charge.whatsapp)}</div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">{getChargeType(charge)}</td>
                      <td className="px-3 py-3">{charge.description}</td>
                      <td className="whitespace-nowrap px-3 py-3">{formatCurrency(charge.value)}</td>
                      <td className="whitespace-nowrap px-3 py-3">{STATUS_LABELS[charge.status]}</td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {paidDate
                          ? `${formatDate(paidDate)}${charge.paidAt ? '' : '*'}`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </section>
  );
}
