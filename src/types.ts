export type BillingType = 'project' | 'monthly' | 'single';
export type Status = 'pending' | 'paid' | 'overdue';
export type ClientStatus = 'active' | 'inactive';

export interface Client {
  id: string;
  name: string;
  whatsapp: string;
  project: string;
  monthlyValue: number;
  status: ClientStatus;
}

export interface Config {
  pixKey: string;
  defaultEntryValue: number;
  defaultMonthlyValue: number;
}

export interface Charge {
  id: string;
  clientName: string;
  whatsapp: string;
  billingType: BillingType;
  description: string;
  dueDate: string;
  status: Status;
  value: number;
  paidAt?: string;
  entryValue?: number;
  monthlyValue?: number;
  isRecurring: boolean;
  recurringMonth?: number;
  parentId?: string;
  createdAt: string;
}

export const DEFAULT_CONFIG: Config = {
  pixKey: '',
  defaultEntryValue: 200.00,
  defaultMonthlyValue: 149.00,
};

export const BILLING_TYPE_LABELS: Record<BillingType, string> = {
  project: 'Novo Projeto (Taxa Fixa + Mensalidade)',
  monthly: 'Apenas Mensalidade',
  single: 'Cobrança Avulsa / Única',
};

export const STATUS_LABELS: Record<Status, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  overdue: 'Atrasado',
};

export const STATUS_COLORS: Record<Status, string> = {
  pending: 'bg-yellow-100 text-yellow-800',
  paid: 'bg-green-100 text-green-800',
  overdue: 'bg-red-100 text-red-800',
};
