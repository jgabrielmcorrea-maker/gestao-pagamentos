import {
  Charge,
  Client,
  Config,
  DEFAULT_CONFIG,
  Expense,
  Project,
  Status,
  WorkspaceMode,
} from './types';
import { format, isBefore, startOfDay, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const CONFIG_KEY = 'gestao_pagamentos_config';
const CHARGES_KEY = 'gestao_pagamentos_charges';
const CLIENTS_KEY = 'gestao_pagamentos_clients';
const PROJECTS_KEY = 'gestao_pagamentos_projects';
const EXPENSES_KEY = 'gestao_pagamentos_expenses';
const ACTIVE_WORKSPACE_KEY = 'gestao_pagamentos_workspace_mode';
const ACCESS_USERNAME_KEY = 'gestao_pagamentos_access_username';
const ACCESS_PASSWORD_KEY = 'gestao_pagamentos_access_password';
const AUTHENTICATED_KEY = 'gestao_pagamentos_authenticated';

const scopedKey = (key: string): string => {
  return workspaceStorage.getMode() === 'demo' ? `${key}_demo` : key;
};

export const workspaceStorage = {
  getMode: (): WorkspaceMode => localStorage.getItem(ACTIVE_WORKSPACE_KEY) === 'demo' ? 'demo' : 'real',
  setMode: (mode: WorkspaceMode): void => localStorage.setItem(ACTIVE_WORKSPACE_KEY, mode),
};

export const accessStorage = {
  getCredentials: (): { username: string; password: string } | null => {
    const username = localStorage.getItem(ACCESS_USERNAME_KEY);
    const password = localStorage.getItem(ACCESS_PASSWORD_KEY);
    return username && password ? { username, password } : null;
  },
  saveCredentials: (username: string, password: string): void => {
    localStorage.setItem(ACCESS_USERNAME_KEY, username.trim().toLowerCase());
    localStorage.setItem(ACCESS_PASSWORD_KEY, password);
  },
  verify: (username: string, password: string): boolean => {
    const credentials = accessStorage.getCredentials();
    return Boolean(
      credentials
      && credentials.username === username.trim().toLowerCase()
      && credentials.password === password,
    );
  },
  isAuthenticated: (): boolean => localStorage.getItem(AUTHENTICATED_KEY) === 'true',
  setAuthenticated: (authenticated: boolean): void => {
    localStorage.setItem(AUTHENTICATED_KEY, authenticated ? 'true' : 'false');
  },
};

export const configStorage = {
  get: (): Config => {
    const stored = localStorage.getItem(scopedKey(CONFIG_KEY));
    if (stored) {
      return { ...DEFAULT_CONFIG, ...JSON.parse(stored) };
    }
    return { ...DEFAULT_CONFIG };
  },
  set: (config: Config): void => {
    localStorage.setItem(scopedKey(CONFIG_KEY), JSON.stringify(config));
  },
};

export const chargesStorage = {
  get: (): Charge[] => {
    const stored = localStorage.getItem(scopedKey(CHARGES_KEY));
    return stored ? JSON.parse(stored) : [];
  },
  set: (charges: Charge[]): void => {
    localStorage.setItem(scopedKey(CHARGES_KEY), JSON.stringify(charges));
  },
};

export const clientsStorage = {
  get: (): Client[] => {
    const stored = localStorage.getItem(scopedKey(CLIENTS_KEY));
    return stored ? JSON.parse(stored) : [];
  },
  set: (clients: Client[]): void => {
    localStorage.setItem(scopedKey(CLIENTS_KEY), JSON.stringify(clients));
  },
};

export const projectsStorage = {
  get: (): Project[] => {
    const stored = localStorage.getItem(scopedKey(PROJECTS_KEY));
    return stored ? JSON.parse(stored) : [];
  },
  set: (projects: Project[]): void => {
    localStorage.setItem(scopedKey(PROJECTS_KEY), JSON.stringify(projects));
  },
};

export const expensesStorage = {
  get: (): Expense[] => {
    const stored = localStorage.getItem(scopedKey(EXPENSES_KEY));
    return stored ? JSON.parse(stored) : [];
  },
  set: (expenses: Expense[]): void => {
    localStorage.setItem(scopedKey(EXPENSES_KEY), JSON.stringify(expenses));
  },
};

export const migrateLegacyClientsToProjects = (): boolean => {
  const migrationKey = `gestao_pagamentos_projects_migrated_${workspaceStorage.getMode()}`;
  if (localStorage.getItem(migrationKey) === 'true') return false;

  if (projectsStorage.get().length === 0) {
    const now = new Date().toISOString();
    const legacyProjects = clientsStorage.get().map(client => ({
      id: `legacy-project-${client.id}`,
      clientId: client.id,
      clientName: client.name,
      name: client.project,
      website: client.website ?? '',
      status: client.status === 'active' ? 'active' as const : 'quote' as const,
      monthlyValue: client.monthlyValue,
      createdAt: now,
    }));
    if (legacyProjects.length > 0) projectsStorage.set(legacyProjects);
  }

  localStorage.setItem(migrationKey, 'true');
  return true;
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
