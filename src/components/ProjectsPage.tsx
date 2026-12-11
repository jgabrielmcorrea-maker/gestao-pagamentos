import { FormEvent, useEffect, useState } from 'react';
import { ExternalLink, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState({
    name: '',
    website: '',
    monthlyValue: 0,
    status: 'quote' as ProjectStatus,
  });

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

  const startEditing = (project: Project) => {
    setEditingId(project.id);
    setEditData({
      name: project.name,
      website: project.website,
      monthlyValue: project.monthlyValue,
      status: project.status,
    });
  };

  const cancelEditing = () => setEditingId(null);

  const saveEdit = (event: FormEvent, projectId: string) => {
    event.preventDefault();
    const updated = projects.map(project => project.id === projectId
      ? { ...project, ...editData, name: editData.name.trim(), website: editData.website.trim() }
      : project);
    projectsStorage.set(updated);
    setProjects(updated);
    setEditingId(null);
    onProjectsUpdate();
  };

  const deleteProject = (project: Project) => {
    if (!window.confirm(`Excluir o cadastro de "${project.name}"? O cliente, as cobranças e o histórico financeiro serão mantidos.`)) return;
    const updated = projects.filter(item => item.id !== project.id);
    projectsStorage.set(updated);
    setProjects(updated);
    if (editingId === project.id) setEditingId(null);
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
            editingId === project.id ? (
              <article key={project.id} className="rounded-2xl border border-blue-200 bg-white p-5 shadow-sm">
                <form onSubmit={event => saveEdit(event, project.id)} className="space-y-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{project.clientName}</p>
                  <div>
                    <label htmlFor={`edit-project-name-${project.id}`} className="mb-1 block text-xs font-semibold text-slate-600">Projeto / site</label>
                    <input id={`edit-project-name-${project.id}`} required value={editData.name} onChange={event => setEditData({ ...editData, name: event.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div>
                    <label htmlFor={`edit-project-website-${project.id}`} className="mb-1 block text-xs font-semibold text-slate-600">Link do site</label>
                    <input id={`edit-project-website-${project.id}`} type="url" value={editData.website} onChange={event => setEditData({ ...editData, website: event.target.value })} placeholder="https://" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor={`edit-project-monthly-${project.id}`} className="mb-1 block text-xs font-semibold text-slate-600">Mensalidade (R$)</label>
                      <input id={`edit-project-monthly-${project.id}`} required type="number" min="0" step="0.01" value={editData.monthlyValue} onChange={event => setEditData({ ...editData, monthlyValue: Number(event.target.value) })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                    </div>
                    <div>
                      <label htmlFor={`edit-project-status-${project.id}`} className="mb-1 block text-xs font-semibold text-slate-600">Status</label>
                      <select id={`edit-project-status-${project.id}`} value={editData.status} onChange={event => setEditData({ ...editData, status: event.target.value as ProjectStatus })} className="w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm">
                        {Object.entries(statusLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button type="submit" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"><Save className="h-4 w-4" /> Salvar</button>
                    <button type="button" onClick={cancelEditing} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"><X className="h-4 w-4" /> Cancelar</button>
                  </div>
                </form>
              </article>
            ) : (
              <article key={project.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{project.clientName}</p>
                    <h3 className="mt-1 font-semibold text-slate-900">{project.name}</h3>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {project.website && <a aria-label={`Abrir site ${project.name}`} href={project.website} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-blue-700 hover:bg-blue-50"><ExternalLink className="h-4 w-4" /></a>}
                    <button type="button" onClick={() => startEditing(project)} aria-label={`Editar ${project.name}`} title="Editar" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-blue-700">
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={() => deleteProject(project)} aria-label={`Excluir ${project.name}`} title="Excluir" className="rounded-lg p-2 text-rose-600 hover:bg-rose-50">
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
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
            )
          ))}
        </div>
      )}
    </section>
  );
}
