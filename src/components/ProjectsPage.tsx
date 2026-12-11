import { FormEvent, useEffect, useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { Client, Project, ProjectStatus } from '../types';
import { clientsStorage, formatCurrency, projectsStorage } from '../utils';

interface ProjectsPageProps {
  projectsRevision: number;
  clientsRevision: number;
  onProjectsUpdate: () => void;
}

const statusLabels: Record<ProjectStatus, string> = {
  quote: 'Orçamento',
  in_progress: 'Em criação',
  active: 'Publicado / ativo',
};

export default function ProjectsPage({ projectsRevision, clientsRevision, onProjectsUpdate }: ProjectsPageProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [clientId, setClientId] = useState('');
  const [name, setName] = useState('');
  const [website, setWebsite] = useState('');
  const [monthlyValue, setMonthlyValue] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => setProjects(projectsStorage.get()), [projectsRevision]);
  useEffect(() => setClients(clientsStorage.get()), [clientsRevision]);

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const client = clients.find(item => item.id === clientId);
    if (!client || !name.trim()) {
      setError('Selecione um cliente e informe o nome do projeto.');
      return;
    }

    const project: Project = {
      id: `project-${Date.now()}`,
      clientId: client.id,
      clientName: client.name,
      name: name.trim(),
      website: website.trim(),
      status: 'quote',
      monthlyValue,
      createdAt: new Date().toISOString(),
    };
    const updated = [...projectsStorage.get(), project];
    projectsStorage.set(updated);
    setProjects(updated);
    setName('');
    setWebsite('');
    setMonthlyValue(0);
    setError('');
    onProjectsUpdate();
  };

  const updateStatus = (projectId: string, status: ProjectStatus) => {
    const updated = projects.map(project => project.id === projectId ? { ...project, status } : project);
    projectsStorage.set(updated);
    setProjects(updated);
    onProjectsUpdate();
  };

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm font-medium text-blue-700">Operação</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Projetos &amp; Sites</h2>
        <p className="mt-1 text-sm text-slate-500">Acompanhe propostas, produção e sites publicados.</p>
      </div>

      <form onSubmit={handleCreate} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-5">
        <div>
          <label htmlFor="project-client" className="mb-1 block text-xs font-semibold text-slate-600">Cliente</label>
          <select id="project-client" required value={clientId} onChange={event => setClientId(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
            <option value="">Selecionar cliente</option>
            {clients.map(client => <option key={client.id} value={client.id}>{client.name}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="project-name" className="mb-1 block text-xs font-semibold text-slate-600">Projeto / site</label>
          <input id="project-name" required value={name} onChange={event => setName(event.target.value)} placeholder="Site institucional" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="project-website" className="mb-1 block text-xs font-semibold text-slate-600">Link do site</label>
          <input id="project-website" type="url" value={website} onChange={event => setWebsite(event.target.value)} placeholder="https://" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="project-monthly" className="mb-1 block text-xs font-semibold text-slate-600">Mensalidade (R$)</label>
          <input id="project-monthly" type="number" min="0" step="0.01" value={monthlyValue} onChange={event => setMonthlyValue(Number(event.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div className="flex items-end">
          <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
            <Plus className="h-4 w-4" /> Novo projeto
          </button>
        </div>
        {error && <p role="alert" className="text-sm text-red-600 md:col-span-2 xl:col-span-5">{error}</p>}
      </form>

      {projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">Nenhum projeto cadastrado. Projetos criados pela tela de cobrança também aparecem aqui.</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map(project => (
            <article key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{project.clientName}</p>
                  <h3 className="mt-1 font-semibold text-slate-900">{project.name}</h3>
                </div>
                {project.website && <a aria-label={`Abrir site ${project.name}`} href={project.website} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"><ExternalLink className="h-4 w-4" /></a>}
              </div>
              <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                <div>
                  <p className="text-xs text-slate-500">Mensalidade</p>
                  <p className="mt-1 font-semibold text-slate-900">{formatCurrency(project.monthlyValue)}</p>
                </div>
                <label className="text-xs text-slate-500">
                  Status
                  <select value={project.status} onChange={event => updateStatus(project.id, event.target.value as ProjectStatus)} className="mt-1 block rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm font-medium text-slate-700">
                    {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
