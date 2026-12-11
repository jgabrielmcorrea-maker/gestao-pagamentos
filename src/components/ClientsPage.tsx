import { useEffect, useState } from 'react';
import { ExternalLink, Plus, Users } from 'lucide-react';
import { Client } from '../types';
import { clientsStorage, formatCurrency, formatWhatsApp } from '../utils';
import ClientsModal from './ClientsModal';

interface ClientsPageProps {
  clientsRevision: number;
  defaultMonthlyValue: number;
  onClientsUpdate: () => void;
  onProjectsUpdate: () => void;
}

export default function ClientsPage({
  clientsRevision,
  defaultMonthlyValue,
  onClientsUpdate,
  onProjectsUpdate,
}: ClientsPageProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [managerOpen, setManagerOpen] = useState(false);

  useEffect(() => setClients(clientsStorage.get()), [clientsRevision]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-blue-700">Operação</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Clientes Salvos</h2>
          <p className="mt-1 text-sm text-slate-500">Contatos, projetos e mensalidades acordadas.</p>
        </div>
        <button type="button" onClick={() => setManagerOpen(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
          <Plus className="h-4 w-4" />
          Gerenciar clientes
        </button>
      </div>

      {clients.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Users className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-medium text-slate-800">Ainda não há clientes cadastrados</p>
          <p className="mt-1 text-sm text-slate-500">Cadastre um cliente ou crie uma cobrança de novo projeto.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {clients.map(client => (
            <article key={client.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900">{client.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{client.company || client.project}</p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${client.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {client.status === 'active' ? 'Ativo' : 'Inativo'}
                </span>
              </div>
              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                <p className="text-slate-600">{client.project} · {formatWhatsApp(client.whatsapp)}</p>
                <p className="font-semibold text-slate-900">{formatCurrency(client.monthlyValue)} <span className="font-normal text-slate-500">/ mês</span></p>
                {client.website && (
                  <a href={client.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline">
                    Abrir site <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <ClientsModal
        isOpen={managerOpen}
        onClose={() => setManagerOpen(false)}
        clientsRevision={clientsRevision}
        defaultMonthlyValue={defaultMonthlyValue}
        onProjectsUpdate={onProjectsUpdate}
        onClientsUpdate={() => {
          onClientsUpdate();
          setClients(clientsStorage.get());
        }}
      />
    </section>
  );
}
