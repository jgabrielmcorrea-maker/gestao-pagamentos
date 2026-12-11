import { FormEvent, useState } from 'react';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { accessStorage, isValidEmail, normalizeEmail, workspaceStorage } from '../utils';

interface AccessGateProps {
  onAuthenticated: () => void;
  onDemo: () => void;
}

export default function AccessGate({ onAuthenticated, onDemo }: AccessGateProps) {
  const credentials = accessStorage.getCredentials();
  const hasCredentials = credentials !== null;
  const requiresEmailMigration = credentials?.requiresEmailMigration ?? false;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const normalizedEmail = normalizeEmail(email);
    if (!isValidEmail(normalizedEmail) || password.length < 6) {
      setError('Informe um e-mail válido e uma senha com pelo menos 6 caracteres.');
      return;
    }

    if (hasCredentials) {
      if (!accessStorage.verify(normalizedEmail, password)) {
        setError('E-mail ou senha incorretos.');
        return;
      }
    }

    accessStorage.saveCredentials(normalizedEmail, password);
    workspaceStorage.setMode('real');
    accessStorage.setAuthenticated(true);
    onAuthenticated();
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden min-h-[600px] flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-700 via-blue-800 to-slate-950 p-10 text-white lg:flex">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border-[40px] border-white/5" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl font-bold text-blue-700">W</span>
            <span className="text-lg font-bold">WebGestor Pro</span>
          </div>
          <div className="relative max-w-md">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Gestão simples, visão completa</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight">Sua agência organizada em um só lugar.</h1>
            <p className="mt-5 leading-7 text-blue-100/80">Acompanhe projetos, clientes, recebimentos e despesas em um painel feito para o dia a dia da sua agência.</p>
          </div>
          <p className="relative text-xs text-blue-100/60">Dados guardados neste navegador.</p>
        </section>

        <section className="p-6 sm:p-10 lg:p-12">
          <div className="mx-auto max-w-md">
            <div className="mb-8 lg:hidden">
              <p className="font-bold text-slate-900">WebGestor Pro</p>
              <p className="text-sm text-slate-500">Agência de sites</p>
            </div>
            <p className="text-sm font-semibold text-blue-700">
              {requiresEmailMigration ? 'Atualize seu acesso' : hasCredentials ? 'Bem-vindo de volta' : 'Primeiro acesso'}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
              {requiresEmailMigration
                ? 'Migre seu acesso para e-mail'
                : hasCredentials ? 'Acesse sua gestão' : 'Crie seu acesso local'}
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-500">
              {requiresEmailMigration
                ? 'Sua conta local antiga usa um nome de usuário. Informe o e-mail que deseja usar e sua senha atual para migrar o acesso sem apagar os dados.'
                : hasCredentials
                  ? 'Entre com o e-mail e a senha definidos neste navegador.'
                  : 'Defina um e-mail e uma senha para abrir a área de gestão.'}
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="access-email" className="mb-1.5 block text-sm font-medium text-slate-700">E-mail</label>
                <input
                  id="access-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                  placeholder="voce@exemplo.com"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                />
              </div>
              <div>
                <label htmlFor="access-password" className="mb-1.5 block text-sm font-medium text-slate-700">Senha</label>
                <div className="relative">
                  <input
                    id="access-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={hasCredentials ? 'current-password' : 'new-password'}
                    minLength={6}
                    required
                    value={password}
                    onChange={event => setPassword(event.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-4 py-3 pr-12 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                    aria-pressed={showPassword}
                    onClick={() => setShowPassword(visible => !visible)}
                    className="absolute inset-y-0 right-0 flex items-center rounded-r-xl px-3 text-slate-500 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500"
                  >
                    {showPassword
                      ? <EyeOff aria-hidden="true" className="h-5 w-5" />
                      : <Eye aria-hidden="true" className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <button type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700">
                {requiresEmailMigration
                  ? 'Migrar e entrar'
                  : hasCredentials ? 'Entrar' : 'Criar acesso e entrar'}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </form>

            <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              ou
              <span className="h-px flex-1 bg-slate-200" />
            </div>
            <button type="button" onClick={onDemo} className="w-full rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-800 transition hover:bg-blue-100">
              Entrar em Modo Demonstração
            </button>
            <p className="mt-6 flex gap-2 rounded-xl bg-amber-50 p-3 text-xs leading-5 text-amber-900">
              <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              Este acesso é apenas uma barreira visual. E-mail e senha ficam em texto local neste navegador; não é autenticação segura.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
