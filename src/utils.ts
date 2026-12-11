import { Charge, Client, Config, DEFAULT_CONFIG, Status } from './types';
import { format, isBefore, startOfDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const CONFIG_KEY = 'gestao_pagamentos_config';
const CHARGES_KEY = 'gestao_pagamentos_charges';
const CLIENTS_KEY = 'gestao_pagamentos_clients';

export const configStorage = {
  get: (): Config => {
    const stored = localStorage.getItem(CONFIG_KEY);
    if (stored) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
    }
    return DEFAULT_CONFIG;
  },
  set: (config: Config): void => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  },
};

export const chargesStorage = {
  get: (): Charge[] => {
    const stored = localStorage.getItem(CHARGES_KEY);
    return stored ? JSON.parse(stored) : [];
  },
  set: (charges: Charge[]): void => {
    localStorage.setItem(CHARGES_KEY, JSON.stringify(charges));
  },
};

export const clientsStorage = {
  get: (): Client[] => {
    const stored = localStorage.getItem(CLIENTS_KEY);
    return stored ? JSON.parse(stored) : [];
  },
  set: (clients: Client[]): void => {
    localStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
  },
};

export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};

export const formatDate = (dateString: string): string => {
  return format(parseISO(dateString), 'dd/MM/yyyy', { locale: ptBR });
};

export const formatWhatsApp = (whatsapp: string): string => {
  const cleaned = whatsapp.replace(/\D/g, '');
  return cleaned;
};

export const calculateStatus = (dueDate: string, currentStatus: Status): Status => {
  if (currentStatus === 'paid') return 'paid';
  
  const today = startOfDay(new Date());
  const due = startOfDay(parseISO(dueDate));
  
  if (isBefore(due, today)) {
    return 'overdue';
  }
  return 'pending';
};

export const updateAllStatuses = (charges: Charge[]): Charge[] => {
  return charges.map(charge => ({
    ...charge,
    status: calculateStatus(charge.dueDate, charge.status),
  }));
};

export const generateWhatsAppMessage = (
  clientName: string,
  description: string,
  value: number,
  dueDate: string,
  pixKey: string,
): string => {
  const formattedValue = formatCurrency(value);
  const formattedDate = formatDate(dueDate);
  
  return `Olá ${clientName}! 👋

Gostaríamos de lembrar sobre o pagamento referente a: ${description}

💰 *Valor:* ${formattedValue}
📅 *Vencimento:* ${formattedDate}
🔑 *Chave Pix:* ${pixKey}

Por favor, realize o pagamento até a data de vencimento. Após o pagamento, nos avise para atualizarmos no sistema.

Obrigado! 🙏`;
};

export const calculateKPIs = (charges: Charge[]) => {
  const today = startOfDay(new Date());
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  
  const totalReceived = charges
    .filter(c => c.status === 'paid')
    .reduce((sum, c) => sum + c.value, 0);
  
  const toReceive = charges
    .filter(c => c.status === 'pending')
    .reduce((sum, c) => sum + c.value, 0);
  
  const overdue = charges
    .filter(c => c.status === 'overdue')
    .reduce((sum, c) => sum + c.value, 0);
  
  const activeRecurring = charges.filter(c => {
    const due = parseISO(c.dueDate);
    return c.isRecurring && 
           c.status === 'paid' &&
           due.getMonth() === currentMonth &&
           due.getFullYear() === currentYear;
  });
  
  const mrr = activeRecurring.reduce((sum, c) => sum + c.value, 0);
  
  return {
    totalReceived,
    toReceive,
    overdue,
    mrr,
  };
};
