import { useEffect, useState } from 'react';
import { Pencil, Save, Trash2, Users, X } from 'lucide-react';
import { Client, ClientStatus, Project } from '../types';
import { clientsStorage, formatCurrency, formatWhatsApp, projectsStorage } from '../utils';

type ClientFormData = Omit<Client, 'id'>;

interface ClientsModalProps {
  isOpen: boolean;
  onClose: () => void;
  clientsRevision: number;
  defaultMonthlyValue: number;
  onClientsUpdate: () => void;
  onProjectsUpdate: () => void;
}

const createEmptyClient = (defaultMonthlyValue: number): ClientFormData => ({
  name: '',
  whatsapp: '',
  project: '',
  company: '',
  website: '',
  monthlyValue: defaultMonthlyValue,
  status: 'active',
});

export default function ClientsModal({
  isOpen,
  onClose,
  clientsRevision,
  defaultMonthlyValue,
  onClientsUpdate,
  onProjectsUpdate,
}: ClientsModalProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<ClientFormData>(() => createEmptyClient(defaultMonthlyValue));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setClients(clientsStorage.get());
    setEditingId(null);
    setFormData(createEmptyClient(defaultMonthlyValue));
    setError('');
  }, [isOpen, clientsRevision, defaultMonthlyValue]);

  if (!isOpen) return null;

  const resetForm = () => {
    setEditingId(null);
    setFormData(createEmptyClient(defaultMonthlyValue));
    setError('');
  };

  const handleSave = (event: React.FormEvent) => {
    event.preventDefault();
    const whatsapp = formatWhatsApp(formData.whatsapp);
    const name = formData.name.trim();
    const project = formData.project.trim();

    if (!/^\d{10,11}$/.test(whatsapp)) {
      setError('Informe um WhatsApp com DDD e 10 ou 11 dígitos.');
      return;
    }
    if (!name || !project) {
      setError('Informe o nome do cliente e o projeto/site.');
      return;
    }

    const duplicate = clients.find(
      client => client.id !== editingId && formatWhatsApp(client.whatsapp) === whatsapp,
    );
    if (duplicate) {
      setError('Já existe um cliente salvo com este WhatsApp.');
      return;
    }

    const client: Client = {
      id: editingId ?? `client-${Date.now()}`,
      name,
      whatsapp,
      project,
      company: formData.company?.trim() || '',
      website: formData.website?.trim() || '',
      monthlyValue: formData.monthlyValue,
      status: formData.status,
    };
    const updatedClients = editingId
      ? clients.map(existing => existing.id === editingId ? client : existing)
      : [...clients, client];

    clientsStorage.set(updatedClients);
    setClients(updatedClients);
    if (!editingId) {
      const project: Project = {
        id: `client-project-${client.id}`,
        clientId: client.id,
        clientName: client.name,
        name: client.project,
        website: client.website ?? '',
        status: client.status === 'active' ? 'active' : 'quote',
        monthlyValue: client.monthlyValue,
        createdAt: new Date().toISOString(),
      };
      projectsStorage.set([...projectsStorage.get(), project]);
      onProjectsUpdate();
    }
    resetForm();
    onClientsUpdate();
  };

  const handleEdit = (client: Client) => {
    setEditingId(client.id);
    setFormData({
      name: client.name,
      whatsapp: formatWhatsApp(client.whatsapp),
      project: client.project,
      company: client.company ?? '',
      website: client.website ?? '',
      monthlyValue: client.monthlyValue,
      status: client.status,
    });
    setError('');
  };

  const handleDelete = (clientId: string) => {
    if (!window.confirm('Excluir este cliente salvo? As cobranças existentes serão mantidas.')) return;

    const updatedClients = clients.filter(client => client.id !== clientId);
    clientsStorage.set(updatedClients);
    setClients(updatedClients);
    if (editingId === clientId) resetForm();
    onClientsUpdate();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="clients-modal-title"
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-lg bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b p-4">
          <h2 id="clients-modal-title" className="flex items-center gap-2 text-xl font-semibold text-gray-800">
            <Users className="h-5 w-5" />
            Clientes
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full p-2 transition-colors hover:bg-gray-100"
          >
            <X className="h-5 w-5 text-gray-500" />
          </button>
        </div>

        <div className="grid gap-6 p-4 md:grid-cols-2">
          <form onSubmit={handleSave} className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-800">
              {editingId ? 'Editar cliente' : 'Novo cliente'}
            </h3>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Nome</label>
              <input
                type="text"
                required
                maxLength={100}
                value={formData.name}
                onChange={event => setFormData({ ...formData, name: event.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">WhatsApp com DDD</label>
              <input
                type="text"
                required
                inputMode="numeric"
                pattern="[0-9]{10,11}"
                title="Informe DDD e número, com 10 ou 11 dígitos."
                maxLength={11}
                value={formData.whatsapp}
                onChange={event => setFormData({
                  ...formData,
                  whatsapp: formatWhatsApp(event.target.value).slice(0, 11),
                })}
                placeholder="11999999999"
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Empresa (opcional)</label>
              <input
                type="text"
                maxLength={120}
                value={formData.company ?? ''}
                onChange={event => setFormData({ ...formData, company: event.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Projeto/Site</label>
              <input
                type="text"
                required
                maxLength={120}
                value={formData.project}
                onChange={event => setFormData({ ...formData, project: event.target.value })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Link do site (opcional)</label>
              <input
                type="url"
                value={formData.website ?? ''}
                onChange={event => setFormData({ ...formData, website: event.target.value })}
                placeholder="https://exemplo.com.br"
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Mensalidade acordada (R$)
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                value={formData.monthlyValue}
                onChange={event => setFormData({
                  ...formData,
                  monthlyValue: Number.parseFloat(event.target.value) || 0,
                })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
              <select
                value={formData.status}
                onChange={event => setFormData({
                  ...formData,
                  status: event.target.value as ClientStatus,
                })}
                className="w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="active">Ativo</option>
                <option value="inactive">Inativo</option>
              </select>
            </div>

            {error && <p role="alert" className="text-sm text-red-600">{error}</p>}

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700"
              >
                <Save className="h-4 w-4" />
                {editingId ? 'Salvar alterações' : 'Salvar cliente'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-md px-4 py-2 text-gray-700 transition-colors hover:bg-gray-100"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>

          <section>
            <h3 className="mb-4 text-lg font-semibold text-gray-800">Clientes salvos</h3>
            {clients.length === 0 ? (
              <p className="text-sm text-gray-500">Nenhum cliente cadastrado.</p>
            ) : (
              <div className="space-y-3">
                {clients.map(client => (
                  <article key={client.id} className="rounded-md border border-gray-200 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="truncate font-medium text-gray-900">{client.name}</h4>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            client.status === 'active'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            {client.status === 'active' ? 'Ativo' : 'Inativo'}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-gray-600">{formatWhatsApp(client.whatsapp)}</p>
                        {client.company && <p className="text-sm text-gray-600">{client.company}</p>}
                        <p className="text-sm text-gray-600">{client.project}</p>
                        {client.website && <p className="truncate text-sm text-blue-700">{client.website}</p>}
                        <p className="mt-1 text-sm font-medium text-gray-800">
                          {formatCurrency(client.monthlyValue)} / mês
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => handleEdit(client)}
                          aria-label={`Editar ${client.name}`}
                          className="rounded p-2 text-blue-600 hover:bg-blue-50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(client.id)}
                          aria-label={`Excluir ${client.name}`}
                          className="rounded p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
