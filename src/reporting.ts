import { addDays, addMonths, format, isValid, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Charge, Client, Expense } from './types';
import { formatWhatsApp, updateAllStatuses } from './utils';

export interface NewClientClose {
  id: string;
  clientName: string;
  whatsapp: string;
  project: string;
  closedAt: string;
  entryAmount: number;
  entryStatus: Charge['status'];
  monthlyAmount: number;
  firstMonthlyDueDate: string;
}

export interface RevenueByMonth {
  month: string;
  label: string;
  amount: number;
}

export interface MonthlyReport {
  month: string;
  monthLabel: string;
  grossRevenue: number;
  forecastRevenue: number;
  projectRevenue: number;
  recurringRevenue: number;
  newClientsClosed: number;
  averageTicket: number;
  delinquencyRate: number;
  overdueRevenue: number;
  payingClients: number;
  newClients: NewClientClose[];
  ledger: Charge[];
  revenueByMonth: RevenueByMonth[];
  paidExpenses: number;
  forecastExpenses: number;
  netProfit: number;
  expensesByMonth: RevenueByMonth[];
}

const isValidDate = (date: string | undefined): date is string => {
  return Boolean(date && isValid(parseISO(date)));
};

const getMonthKey = (date: string | undefined): string | undefined => {
  return isValidDate(date) ? format(parseISO(date), 'yyyy-MM') : undefined;
};

export const getEffectivePaymentDate = (charge: Charge): string | undefined => {
  if (charge.status !== 'paid') return undefined;
  return isValidDate(charge.paidAt) ? charge.paidAt : charge.dueDate;
};

const getClosingDate = (charge: Charge): string => {
  return isValidDate(charge.createdAt) ? charge.createdAt : charge.dueDate;
};

const getClientKey = (charge: Pick<Charge, 'whatsapp' | 'clientName'>): string => {
  return formatWhatsApp(charge.whatsapp) || charge.clientName.trim().toLocaleLowerCase();
};

const isProjectSetupCharge = (charge: Charge): boolean => {
  return charge.billingType === 'project' && !charge.isRecurring;
};

const getFirstMonthlyCharge = (charges: Charge[], setupCharge: Charge): Charge | undefined => {
  const projectId = setupCharge.parentId
    ?? (setupCharge.id.endsWith('-entry') ? setupCharge.id.slice(0, -'-entry'.length) : undefined);

  if (projectId) {
    const linkedCharge = charges.find(charge =>
      charge.billingType === 'project'
      && charge.isRecurring
      && charge.recurringMonth === 1
      && charge.parentId === projectId,
    );
    if (linkedCharge) return linkedCharge;
  }

  return charges.find(charge =>
    charge.billingType === 'project'
    && charge.isRecurring
    && charge.recurringMonth === 1
    && getClientKey(charge) === getClientKey(setupCharge)
    && charge.createdAt === setupCharge.createdAt,
  );
};

const getPaidRevenue = (charges: Charge[], month: string): number => {
  return charges
    .filter(charge => getMonthKey(getEffectivePaymentDate(charge)) === month)
    .reduce((sum, charge) => sum + charge.value, 0);
};

const getRevenueTrend = (charges: Charge[], month: string): RevenueByMonth[] => {
  const selectedMonth = parseISO(`${month}-01`);
  return Array.from({ length: 6 }, (_, index) => {
    const date = addMonths(selectedMonth, index - 5);
    const monthKey = format(date, 'yyyy-MM');
    return {
      month: monthKey,
      label: format(date, 'MMM yy', { locale: ptBR }),
      amount: getPaidRevenue(charges, monthKey),
    };
  });
};

const getEffectiveExpenseDate = (expense: Expense): string | undefined => {
  if (expense.status !== 'paid') return undefined;
  return isValidDate(expense.paidAt) ? expense.paidAt : expense.dueDate;
};

const getExpenseTrend = (expenses: Expense[], month: string): RevenueByMonth[] => {
  const selectedMonth = parseISO(`${month}-01`);
  return Array.from({ length: 6 }, (_, index) => {
    const date = addMonths(selectedMonth, index - 5);
    const monthKey = format(date, 'yyyy-MM');
    const amount = expenses
      .filter(expense => getMonthKey(getEffectiveExpenseDate(expense)) === monthKey)
      .reduce((sum, expense) => sum + expense.amount, 0);
    return {
      month: monthKey,
      label: format(date, 'MMM yy', { locale: ptBR }),
      amount,
    };
  });
};

export const buildMonthlyReport = (
  storedCharges: Charge[],
  clients: Client[],
  month: string,
  storedExpenses: Expense[] = [],
): MonthlyReport => {
  const charges = updateAllStatuses(storedCharges);
  const selectedMonthDate = parseISO(`${month}-01`);
  const monthLabel = format(selectedMonthDate, "MMMM 'de' yyyy", { locale: ptBR });
  const paidInMonth = charges.filter(charge =>
    getMonthKey(getEffectivePaymentDate(charge)) === month,
  );
  const dueInMonth = charges.filter(charge => getMonthKey(charge.dueDate) === month);
  const overdueRevenue = dueInMonth
    .filter(charge => charge.status === 'overdue')
    .reduce((sum, charge) => sum + charge.value, 0);
  const forecastRevenue = dueInMonth.reduce((sum, charge) => sum + charge.value, 0);
  const expensesDueInMonth = storedExpenses.filter(expense => getMonthKey(expense.dueDate) === month);
  const paidExpenses = storedExpenses
    .filter(expense => getMonthKey(getEffectiveExpenseDate(expense)) === month)
    .reduce((sum, expense) => sum + expense.amount, 0);
  const forecastExpenses = expensesDueInMonth.reduce((sum, expense) => sum + expense.amount, 0);
  const projectRevenue = paidInMonth
    .filter(isProjectSetupCharge)
    .reduce((sum, charge) => sum + charge.value, 0);
  const recurringRevenue = paidInMonth
    .filter(charge => charge.isRecurring)
    .reduce((sum, charge) => sum + charge.value, 0);
  const grossRevenue = paidInMonth.reduce((sum, charge) => sum + charge.value, 0);
  const payingClients = new Set(paidInMonth.map(getClientKey)).size;

  const firstProjectByClient = new Map<string, Charge>();
  charges.filter(isProjectSetupCharge).forEach(charge => {
    const key = getClientKey(charge);
    const existing = firstProjectByClient.get(key);
    if (!existing || getClosingDate(charge) < getClosingDate(existing)) {
      firstProjectByClient.set(key, charge);
    }
  });

  const clientsByKey = new Map(
    clients.map(client => [formatWhatsApp(client.whatsapp), client] as const),
  );
  const newClients = [...firstProjectByClient.values()]
    .filter(charge => getMonthKey(getClosingDate(charge)) === month)
    .map((setupCharge): NewClientClose => {
      const savedClient = clientsByKey.get(formatWhatsApp(setupCharge.whatsapp));
      const firstMonthlyCharge = getFirstMonthlyCharge(charges, setupCharge);
      return {
        id: setupCharge.id,
        clientName: savedClient?.name || setupCharge.clientName,
        whatsapp: formatWhatsApp(setupCharge.whatsapp),
        project: savedClient?.project || setupCharge.description,
        closedAt: getClosingDate(setupCharge),
        entryAmount: setupCharge.value,
        entryStatus: setupCharge.status,
        monthlyAmount: firstMonthlyCharge?.value
          ?? setupCharge.monthlyValue
          ?? savedClient?.monthlyValue
          ?? 0,
        firstMonthlyDueDate: firstMonthlyCharge?.dueDate
          ?? format(addDays(parseISO(setupCharge.dueDate), 30), 'yyyy-MM-dd'),
      };
    })
    .sort((a, b) => a.closedAt.localeCompare(b.closedAt));

  const ledger = charges
    .filter(charge =>
      getMonthKey(charge.dueDate) === month
      || getMonthKey(getEffectivePaymentDate(charge)) === month,
    )
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return {
    month,
    monthLabel,
    grossRevenue,
    forecastRevenue,
    projectRevenue,
    recurringRevenue,
    newClientsClosed: newClients.length,
    averageTicket: payingClients === 0 ? 0 : grossRevenue / payingClients,
    delinquencyRate: forecastRevenue === 0 ? 0 : (overdueRevenue / forecastRevenue) * 100,
    overdueRevenue,
    payingClients,
    newClients,
    ledger,
    revenueByMonth: getRevenueTrend(charges, month),
    paidExpenses,
    forecastExpenses,
    netProfit: grossRevenue - paidExpenses,
    expensesByMonth: getExpenseTrend(storedExpenses, month),
  };
};
