import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Save, Upload } from 'lucide-react';
import { isValid, parseISO } from 'date-fns';
import { Charge, Client, Config, DEFAULT_CONFIG, Expense, Project, WorkspaceMode } from '../types';
import {
  chargesStorage,
  clientsStorage,
  configStorage,
  expensesStorage,
  projectsStorage,
} from '../utils';

interface SettingsPageProps {
  config: Config;
  mode: WorkspaceMode;
  onConfigChange: (config: Config) => void;
  onDataRestored: () => void;
}

interface WorkspaceBackup {
  app: 'webgestor-pro';
  schemaVersion: 1;
  workspace: WorkspaceMode;
  exportedAt: string;
  data: {
    config: Config;
    clients: Client[];
    charges: Charge[];
    projects: Project[];
    expenses: Expense[];
  };
}

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
);

const isString = (value: unknown): value is string => typeof value === 'string';
const isNonNegativeNumber = (value: unknown): value is number => (
  typeof value === 'number' && Number.isFinite(value) && value >= 0
);
const isDateString = (value: unknown): value is string => (
  isString(value) && value.length > 0 && isValid(parseISO(value))
);

const isConfig = (value: unknown): value is Config => {
  if (!isRecord(value)) return false;
  return isString(value.pixKey)
    && isNonNegativeNumber(value.defaultEntryValue)
    && isNonNegativeNumber(value.defaultMonthlyValue);
};

const isClient = (value: unknown): value is Client => {
  if (!isRecord(value)) return false;
  return isString(value.id)
    && isString(value.name)
    && isString(value.whatsapp)
    && isString(value.project)
    && (value.company === undefined || isString(value.company))
    && (value.website === undefined || isString(value.website))
    && isNonNegativeNumber(value.monthlyValue)
    && (value.status === 'active' || value.status === 'inactive');
};

const isCharge = (value: unknown): value is Charge => {
  if (!isRecord(value)) return false;
  return isString(value.id)
    && isString(value.clientName)
    && isString(value.whatsapp)
    && (value.billingType === 'project' || value.billingType === 'monthly' || value.billingType === 'single')
    && isString(value.description)
    && isDateString(value.dueDate)
    && (value.status === 'pending' || value.status === 'paid' || value.status === 'overdue')
    && isNonNegativeNumber(value.value)
    && (value.paidAt === undefined || isDateString(value.paidAt))
    && (value.entryValue === undefined || isNonNegativeNumber(value.entryValue))
    && (value.monthlyValue === undefined || isNonNegativeNumber(value.monthlyValue))
    && typeof value.isRecurring === 'boolean'
    && (value.recurringMonth === undefined || (
      typeof value.recurringMonth === 'number'
      && Number.isInteger(value.recurringMonth)
      && value.recurringMonth >= 0
    ))
    && (value.parentId === undefined || isString(value.parentId))
    && isDateString(value.createdAt);
};

const isProject = (value: unknown): value is Project => {
  if (!isRecord(value)) return false;
  return isString(value.id)
    && (value.clientId === undefined || isString(value.clientId))
    && isString(value.clientName)
    && isString(value.name)
    && isString(value.website)
    && (value.status === 'quote' || value.status === 'in_progress' || value.status === 'active')
    && isNonNegativeNumber(value.monthlyValue)
    && isDateString(value.createdAt);
};

const isExpense = (value: unknown): value is Expense => {
  if (!isRecord(value)) return false;
  return isString(value.id)
    && isString(value.description)
    && isString(value.category)
    && isNonNegativeNumber(value.amount)
    && isDateString(value.dueDate)
    && (value.status === 'pending' || value.status === 'paid')
    && (value.paidAt === undefined || isDateString(value.paidAt))
    && isDateString(value.createdAt);
};

const isWorkspaceBackup = (value: unknown): value is WorkspaceBackup => {
  if (!isRecord(value)
    || value.app !== 'webgestor-pro'
    || value.schemaVersion !== 1
    || (value.workspace !== 'real' && value.workspace !== 'demo')
    || !isString(value.exportedAt)
    || !isRecord(value.data)) return false;

  const data = value.data;
  return isConfig(data.config)
    && Array.isArray(data.clients) && data.clients.every(isClient)
    && Array.isArray(data.charges) && data.charges.every(isCharge)
    && Array.isArray(data.projects) && data.projects.every(isProject)
    && Array.isArray(data.expenses) && data.expenses.every(isExpense);
};

const validateBackup = (value: unknown): { backup?: WorkspaceBackup; error?: string } => {
  if (!isWorkspaceBackup(value)) {
    return { error: 'Arquivo inválido, incompleto ou com campos inválidos. Nenhum dado foi alterado.' };
  }
  return { backup: value };
};

const toBackup = (mode: WorkspaceMode): WorkspaceBackup => ({
  app: 'webgestor-pro',
  schemaVersion: 1,
  workspace: mode,
  exportedAt: new Date().toISOString(),
  data: {
    config: configStorage.get(),
    clients: clientsStorage.get(),
    charges: chargesStorage.get(),
    projects: projectsStorage.get(),
    expenses: expensesStorage.get(),
  },
});

export default function SettingsPage({ config, mode, onConfigChange, onDataRestored }: SettingsPageProps) {
  const [formData, setFormData] = useState<Config>(config);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => setFormData(config), [config]);

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    configStorage.set(formData);
    onConfigChange(formData);
    setMessage('Configurações salvas neste navegador.');
    setError('');
  };

  const handleCopyPix = async () => {
    if (!formData.pixKey.trim()) {
      setError('Cadastre uma chave Pix antes de copiá-la.');
      return;
    }
    try {
      await navigator.clipboard.writeText(formData.pixKey);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      setError('');
    } catch {
      setError('Não foi possível copiar. Verifique a permissão da área de transferência do navegador.');
    }
  };

  const handleExport = () => {
    const backup = toBackup(mode);
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `webgestor-pro-backup-${mode}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setMessage('Backup exportado. Guarde o arquivo em local seguro.');
    setError('');
  };

  const handleRestore = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setMessage('');
    setError('');
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      setError('Não foi possível ler o JSON. Nenhum dado foi alterado.');
      return;
    }

    const result = validateBackup(parsed);
    if (!result.backup) {
      setError(result.error ?? 'Backup inválido. Nenhum dado foi alterado.');
      return;
    }
    if (result.backup.workspace !== mode) {
      setError(`Este backup pertence ao modo ${result.backup.workspace === 'demo' ? 'demonstração' : 'real'}. Abra esse modo antes de restaurar; os modos não são misturados.`);
      return;
    }
    if (!window.confirm(`Restaurar este backup substituirá os dados atuais do modo ${mode === 'demo' ? 'demonstração' : 'real'}. Deseja continuar?`)) return;

    const { data } = result.backup;
    const suffix = mode === 'demo' ? '_demo' : '';
    const storageKeys = [
      `gestao_pagamentos_config${suffix}`,
      `gestao_pagamentos_clients${suffix}`,
      `gestao_pagamentos_charges${suffix}`,
      `gestao_pagamentos_projects${suffix}`,
      `gestao_pagamentos_expenses${suffix}`,
    ];
    const previousValues = storageKeys.map(key => localStorage.getItem(key));
    try {
      configStorage.set({ ...DEFAULT_CONFIG, ...data.config });
      clientsStorage.set(data.clients);
      chargesStorage.set(data.charges);
      projectsStorage.set(data.projects);
      expensesStorage.set(data.expenses);
    } catch {
      let restored = true;
      storageKeys.forEach((key, index) => {
        try {
          const previous = previousValues[index];
          if (previous === null) localStorage.removeItem(key);
          else localStorage.setItem(key, previous);
        } catch {
          restored = false;
        }
      });
      setError(restored
        ? 'Falha ao gravar o backup. Os dados anteriores foram preservados.'
        : 'Falha ao gravar e reverter o backup. Verifique o espaço disponível no navegador antes de continuar.');
      return;
    }

    onConfigChange({ ...DEFAULT_CONFIG, ...data.config });
    onDataRestored();
    setFormData({ ...DEFAULT_CONFIG, ...data.config });
    setMessage('Backup restaurado com sucesso nesta área de trabalho.');
    setError('');
  };

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm font-medium text-blue-700">Sistema</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Configurações</h2>
        <p className="mt-1 text-sm text-slate-500">Preferências da cobrança e portabilidade dos dados locais.</p>
      </div>

      <form onSubmit={handleSave} className="max-w-3xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <label htmlFor="settings-pix" className="mb-1.5 block text-sm font-medium text-slate-700">Chave Pix</label>
          <div className="flex gap-2">
            <input id="settings-pix" value={formData.pixKey} onChange={event => setFormData({ ...formData, pixKey: event.target.value })} placeholder="CPF, e-mail, telefone ou chave aleatória" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
            <button type="button" onClick={handleCopyPix} aria-label="Copiar chave Pix" className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm text-slate-700 hover:bg-slate-50">
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              <span className="hidden sm:inline">{copied ? 'Copiado' : 'Copiar'}</span>
            </button>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-entry" className="mb-1.5 block text-sm font-medium text-slate-700">Valor padrão da taxa fixa (R$)</label>
            <input id="settings-entry" type="number" min="0" step="0.01" value={formData.defaultEntryValue} onChange={event => setFormData({ ...formData, defaultEntryValue: Number(event.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
          <div>
            <label htmlFor="settings-monthly" className="mb-1.5 block text-sm font-medium text-slate-700">Valor padrão da mensalidade (R$)</label>
            <input id="settings-monthly" type="number" min="0" step="0.01" value={formData.defaultMonthlyValue} onChange={event => setFormData({ ...formData, defaultMonthlyValue: Number(event.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Save className="h-4 w-4" /> Salvar configurações</button>
          <span className="text-xs text-slate-500">Dados salvos neste navegador e nesta área de trabalho.</span>
        </div>
      </form>

      <section className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div>
          <h3 className="font-semibold text-slate-900">Backup e restauração</h3>
          <p className="mt-1 text-sm text-slate-500">O arquivo inclui clientes, projetos, cobranças, despesas e configurações do modo atual ({mode === 'demo' ? 'demonstração' : 'real'}), mas não inclui o acesso local.</p>
        </div>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button type="button" onClick={handleExport} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"><Download className="h-4 w-4" /> Exportar backup JSON</button>
          <button type="button" onClick={() => fileInput.current?.click()} className="inline-flex items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-800 hover:bg-blue-100"><Upload className="h-4 w-4" /> Validar e restaurar backup</button>
          <input ref={fileInput} type="file" accept="application/json,.json" onChange={handleRestore} className="hidden" />
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500">A restauração exige um arquivo válido do mesmo modo e confirmação antes de substituir os dados atuais. Arquivos inválidos não alteram o armazenamento.</p>
      </section>

      {(error || message) && <p role={error ? 'alert' : 'status'} className={`max-w-3xl rounded-lg px-4 py-3 text-sm ${error ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`}>{error || message}</p>}
    </section>
  );
}
