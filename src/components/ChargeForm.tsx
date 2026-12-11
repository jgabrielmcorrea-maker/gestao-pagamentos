import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Charge, BillingType, Client, Config, Project } from '../types';
import { chargesStorage, clientsStorage, formatWhatsApp, projectsStorage, updateAllStatuses } from '../utils';
import { addDays, format, parseISO } from 'date-fns';

interface ChargeFormProps {
  config: Config;
  onChargeCreated: () => void;
  clientsRevision: number;
  onClientsUpdate: () => void;
  onProjectsUpdate: () => void;
}

export default function ChargeForm({
  config,
  onChargeCreated,
  clientsRevision,
  onClientsUpdate,
  onProjectsUpdate,
}: ChargeFormProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [formData, setFormData] = useState({
    clientName: '',
    whatsapp: '',
    billingType: 'monthly' as BillingType,
    description: '',
    dueDate: format(new Date(), 'yyyy-MM-dd'),
    entryValue: config.defaultEntryValue,
    monthlyValue: config.defaultMonthlyValue,
    singleValue: config.defaultMonthlyValue,
  });

  useEffect(() => {
    setClients(clientsStorage.get());
  }, [clientsRevision]);

  const handleClientSelect = (clientId: string) => {
    setSelectedClientId(clientId);
    const selectedClient = clients.find(client => client.id === clientId);
    if (!selectedClient) return;

    setFormData(current => ({
      ...current,
      clientName: selectedClient.name,
      whatsapp: formatWhatsApp(selectedClient.whatsapp),
      description: selectedClient.project,
      monthlyValue: selectedClient.monthlyValue,
      singleValue: selectedClient.monthlyValue,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const charges = updateAllStatuses(chargesStorage.get());
    const newCharges = [...charges];
    
    const id = Date.now().toString();
    const createdAt = new Date().toISOString();

    if (formData.billingType === 'project') {
      const savedClients = clientsStorage.get();
      const normalizedWhatsApp = formatWhatsApp(formData.whatsapp);
      const existingClient = savedClients.find(
        client => formatWhatsApp(client.whatsapp) === normalizedWhatsApp,
      );

      if (!existingClient) {
        const newClient: Client = {
          id: `client-${id}`,
          name: formData.clientName.trim(),
          whatsapp: normalizedWhatsApp,
          project: formData.description.trim(),
          monthlyValue: formData.monthlyValue,
          status: 'active',
        };
        clientsStorage.set([
          ...savedClients,
          newClient,
        ]);
        onClientsUpdate();
      }

      const project: Project = {
        id: `project-${id}`,
        clientId: existingClient?.id ?? `client-${id}`,
        clientName: formData.clientName.trim(),
        name: formData.description.trim(),
        website: existingClient?.website ?? '',
        status: 'in_progress',
        monthlyValue: formData.monthlyValue,
        createdAt,
      };
      projectsStorage.set([...projectsStorage.get(), project]);
      onProjectsUpdate();

      const entryCharge: Charge = {
        id: `${id}-entry`,
        clientName: formData.clientName,
        whatsapp: formData.whatsapp,
        billingType: 'project',
        description: formData.description,
        dueDate: formData.dueDate,
        status: 'pending',
        value: formData.entryValue,
        entryValue: formData.entryValue,
        monthlyValue: formData.monthlyValue,
        isRecurring: false,
        parentId: id,
        createdAt,
      };
      
      const monthlyDueDate = format(addDays(parseISO(formData.dueDate), 30), 'yyyy-MM-dd');
      const monthlyCharge: Charge = {
        id: `${id}-monthly-1`,
        clientName: formData.clientName,
        whatsapp: formData.whatsapp,
        billingType: 'project',
        description: formData.description,
        dueDate: monthlyDueDate,
        status: 'pending',
        value: formData.monthlyValue,
        entryValue: formData.entryValue,
        monthlyValue: formData.monthlyValue,
        isRecurring: true,
        recurringMonth: 1,
        parentId: id,
        createdAt,
      };
      
      newCharges.push(entryCharge, monthlyCharge);
    } else if (formData.billingType === 'monthly') {
      const charge: Charge = {
        id,
        clientName: formData.clientName,
        whatsapp: formData.whatsapp,
        billingType: 'monthly',
        description: formData.description,
        dueDate: formData.dueDate,
        status: 'pending',
        value: formData.singleValue,
        monthlyValue: formData.singleValue,
        isRecurring: true,
        recurringMonth: 1,
        createdAt,
      };
      newCharges.push(charge);
    } else {
      const charge: Charge = {
        id,
        clientName: formData.clientName,
        whatsapp: formData.whatsapp,
        billingType: 'single',
        description: formData.description,
        dueDate: formData.dueDate,
        status: 'pending',
        value: formData.singleValue,
        isRecurring: false,
        createdAt,
      };
      newCharges.push(charge);
    }

    chargesStorage.set(newCharges);
    onChargeCreated();
    
    setFormData({
      clientName: '',
      whatsapp: '',
      billingType: 'monthly',
      description: '',
      dueDate: format(new Date(), 'yyyy-MM-dd'),
      entryValue: config.defaultEntryValue,
      monthlyValue: config.defaultMonthlyValue,
      singleValue: config.defaultMonthlyValue,
    });
    setSelectedClientId('');
  };

  const handleWhatsAppChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, '');
    setFormData({ ...formData, whatsapp: value });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200 mb-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <Plus className="w-5 h-5" />
        Nova Cobrança
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="saved-client" className="block text-sm font-medium text-gray-700 mb-1">
            Selecionar Cliente Salvo
          </label>
          <select
            id="saved-client"
            value={selectedClientId}
            onChange={(e) => handleClientSelect(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Novo cliente ou preencher manualmente</option>
            {clients.filter(client => client.status === 'active').map(client => (
              <option key={client.id} value={client.id}>
                {client.name} — {formatWhatsApp(client.whatsapp)}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="charge-client-name" className="block text-sm font-medium text-gray-700 mb-1">
              Nome do Cliente
            </label>
            <input
              type="text"
              id="charge-client-name"
              required
              value={formData.clientName}
              onChange={(e) => setFormData({ ...formData, clientName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Nome completo"
            />
          </div>
          
          <div>
            <label htmlFor="charge-whatsapp" className="block text-sm font-medium text-gray-700 mb-1">
              WhatsApp (apenas números com DDD)
            </label>
            <input
              type="text"
              id="charge-whatsapp"
              required
              value={formData.whatsapp}
              onChange={handleWhatsAppChange}
              inputMode="numeric"
              pattern="[0-9]{10,11}"
              title="Informe DDD e número, com 10 ou 11 dígitos."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="11999999999"
              maxLength={11}
            />
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="charge-billing-type" className="block text-sm font-medium text-gray-700 mb-1">
              Tipo de Cobrança
            </label>
            <select
              id="charge-billing-type"
              value={formData.billingType}
              onChange={(e) => setFormData({ ...formData, billingType: e.target.value as BillingType })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="project">Novo Projeto (Taxa Fixa + Mensalidade)</option>
              <option value="monthly">Apenas Mensalidade</option>
              <option value="single">Cobrança Avulsa / Única</option>
            </select>
          </div>
          
          <div>
            <label htmlFor="charge-due-date" className="block text-sm font-medium text-gray-700 mb-1">
              Data de Vencimento
            </label>
            <input
              type="date"
              id="charge-due-date"
              required
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        
        <div>
          <label htmlFor="charge-description" className="block text-sm font-medium text-gray-700 mb-1">
            Descrição
          </label>
          <input
            type="text"
            id="charge-description"
            required
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Ex: Criação de site institucional"
          />
        </div>
        
        {formData.billingType === 'project' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="charge-entry-value" className="block text-sm font-medium text-gray-700 mb-1">
                Taxa Fixa / Implantação (R$)
              </label>
              <input
                type="number"
                id="charge-entry-value"
                step="0.01"
                min="0"
                required
                value={formData.entryValue}
                onChange={(e) => setFormData({ ...formData, entryValue: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            
            <div>
              <label htmlFor="charge-monthly-value" className="block text-sm font-medium text-gray-700 mb-1">
                Valor da Mensalidade (R$)
              </label>
              <input
                type="number"
                id="charge-monthly-value"
                step="0.01"
                min="0"
                required
                value={formData.monthlyValue}
                onChange={(e) => setFormData({ ...formData, monthlyValue: parseFloat(e.target.value) || 0 })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}
        
        {(formData.billingType === 'monthly' || formData.billingType === 'single') && (
          <div>
            <label htmlFor="charge-single-value" className="block text-sm font-medium text-gray-700 mb-1">
              Valor (R$)
            </label>
            <input
              type="number"
              id="charge-single-value"
              step="0.01"
              min="0"
              required
              value={formData.singleValue}
              onChange={(e) => setFormData({ ...formData, singleValue: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
        
        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors font-medium"
        >
          Criar Cobrança
        </button>
      </form>
    </div>
  );
}
