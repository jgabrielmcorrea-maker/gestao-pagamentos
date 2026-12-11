import { addDays, format } from 'date-fns';
import { Charge, Client, Expense, Project } from './types';
import {
  chargesStorage,
  clientsStorage,
  configStorage,
  expensesStorage,
  projectsStorage,
  workspaceStorage,
} from './utils';

const DEMO_INITIALIZED_KEY = 'gestao_pagamentos_demo_initialized';
const DEMO_DATA_KEYS = [
  'gestao_pagamentos_config_demo',
  'gestao_pagamentos_charges_demo',
  'gestao_pagamentos_clients_demo',
  'gestao_pagamentos_projects_demo',
  'gestao_pagamentos_expenses_demo',
];

export const seedDemoWorkspace = (): void => {
  workspaceStorage.setMode('demo');
  if (localStorage.getItem(DEMO_INITIALIZED_KEY) === 'true') return;

  if (DEMO_DATA_KEYS.some(key => localStorage.getItem(key) !== null)) {
    localStorage.setItem(DEMO_INITIALIZED_KEY, 'true');
    return;
  }

  const today = new Date();
  const isoDate = (offset: number): string => format(addDays(today, offset), 'yyyy-MM-dd');
  const createdAt = today.toISOString();

  const clients: Client[] = [
    {
      id: 'demo-client-1',
      name: 'Cliente Exemplo Alpha',
      whatsapp: '00000000001',
      project: 'Site institucional',
      company: 'Empresa Fictícia Alpha',
      website: 'https://alpha.example',
      monthlyValue: 249,
      status: 'active',
    },
    {
      id: 'demo-client-2',
      name: 'Cliente Exemplo Beta',
      whatsapp: '00000000002',
      project: 'Loja virtual',
      company: 'Empresa Fictícia Beta',
      website: 'https://beta.example',
      monthlyValue: 399,
      status: 'active',
    },
    {
      id: 'demo-client-3',
      name: 'Cliente Exemplo Gama',
      whatsapp: '00000000003',
      project: 'Landing page',
      company: 'Empresa Fictícia Gama',
      website: '',
      monthlyValue: 149,
      status: 'inactive',
    },
  ];

  const projects: Project[] = [
    {
      id: 'demo-project-1',
      clientId: clients[0].id,
      clientName: clients[0].name,
      name: clients[0].project,
      website: clients[0].website ?? '',
      status: 'active',
      monthlyValue: 249,
      createdAt,
    },
    {
      id: 'demo-project-2',
      clientId: clients[1].id,
      clientName: clients[1].name,
      name: clients[1].project,
      website: clients[1].website ?? '',
      status: 'in_progress',
      monthlyValue: 399,
      createdAt,
    },
    {
      id: 'demo-project-3',
      clientId: clients[2].id,
      clientName: clients[2].name,
      name: clients[2].project,
      website: '',
      status: 'quote',
      monthlyValue: 149,
      createdAt,
    },
  ];

  const charges: Charge[] = [
    {
      id: 'demo-charge-paid',
      clientName: clients[0].name,
      whatsapp: clients[0].whatsapp,
      billingType: 'project',
      description: 'Taxa fixa de implantação',
      dueDate: isoDate(-8),
      status: 'paid',
      value: 1200,
      paidAt: isoDate(-6),
      entryValue: 1200,
      monthlyValue: 249,
      isRecurring: false,
      parentId: 'demo-project-1',
      createdAt,
    },
    {
      id: 'demo-charge-recurring-paid',
      clientName: clients[0].name,
      whatsapp: clients[0].whatsapp,
      billingType: 'project',
      description: 'Mensalidade de hospedagem e suporte',
      dueDate: isoDate(-3),
      status: 'paid',
      value: 249,
      paidAt: isoDate(-2),
      monthlyValue: 249,
      isRecurring: true,
      recurringMonth: 2,
      parentId: 'demo-project-1',
      createdAt,
    },
    {
      id: 'demo-charge-pending',
      clientName: clients[1].name,
      whatsapp: clients[1].whatsapp,
      billingType: 'project',
      description: 'Mensalidade de loja virtual',
      dueDate: isoDate(4),
      status: 'pending',
      value: 399,
      monthlyValue: 399,
      isRecurring: true,
      recurringMonth: 1,
      parentId: 'demo-project-2',
      createdAt,
    },
    {
      id: 'demo-charge-overdue',
      clientName: clients[2].name,
      whatsapp: clients[2].whatsapp,
      billingType: 'single',
      description: 'Ajustes de conteúdo',
      dueDate: isoDate(-5),
      status: 'overdue',
      value: 180,
      isRecurring: false,
      createdAt,
    },
  ];

  const expenses: Expense[] = [
    {
      id: 'demo-expense-paid',
      description: 'Hospedagem de projetos',
      category: 'Hospedagem',
      amount: 89.9,
      dueDate: isoDate(-4),
      status: 'paid',
      paidAt: isoDate(-4),
      createdAt,
    },
    {
      id: 'demo-expense-pending',
      description: 'Renovação de domínio',
      category: 'Domínio',
      amount: 59.9,
      dueDate: isoDate(6),
      status: 'pending',
      createdAt,
    },
  ];

  configStorage.set({
    pixKey: 'demo@webgestor.example',
    defaultEntryValue: 500,
    defaultMonthlyValue: 249,
  });
  clientsStorage.set(clients);
  projectsStorage.set(projects);
  chargesStorage.set(charges);
  expensesStorage.set(expenses);
  localStorage.setItem(DEMO_INITIALIZED_KEY, 'true');
};
