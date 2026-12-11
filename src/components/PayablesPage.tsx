import { FormEvent, useEffect, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { Expense } from '../types';
import { expensesStorage, formatCurrency, formatDate } from '../utils';

interface PayablesPageProps {
  expensesRevision: number;
  onExpensesUpdate: () => void;
}

export default function PayablesPage({ expensesRevision, onExpensesUpdate }: PayablesPageProps) {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Hospedagem');
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => setExpenses(expensesStorage.get()), [expensesRevision]);

  const handleCreate = (event: FormEvent) => {
    event.preventDefault();
    const expense: Expense = {
      id: `expense-${Date.now()}`,
      description: description.trim(),
      category: category.trim(),
      amount,
      dueDate,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    const updated = [...expensesStorage.get(), expense];
    expensesStorage.set(updated);
    setExpenses(updated);
    setDescription('');
    setAmount(0);
    onExpensesUpdate();
  };

  const markPaid = (expenseId: string) => {
    const paidAt = new Date().toISOString().slice(0, 10);
    const updated = expenses.map(expense => expense.id === expenseId ? { ...expense, status: 'paid' as const, paidAt } : expense);
    expensesStorage.set(updated);
    setExpenses(updated);
    onExpensesUpdate();
  };

  const remove = (expenseId: string) => {
    if (!window.confirm('Excluir esta conta a pagar?')) return;
    const updated = expenses.filter(expense => expense.id !== expenseId);
    expensesStorage.set(updated);
    setExpenses(updated);
    onExpensesUpdate();
  };

  const pendingTotal = expenses.filter(expense => expense.status === 'pending').reduce((sum, expense) => sum + expense.amount, 0);

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm font-medium text-blue-700">Financeiro</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Contas a Pagar</h2>
        <p className="mt-1 text-sm text-slate-500">Registre despesas de domínio, hospedagem e operação.</p>
      </div>

      <form onSubmit={handleCreate} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-5">
        <div>
          <label htmlFor="expense-description" className="mb-1 block text-xs font-semibold text-slate-600">Descrição</label>
          <input id="expense-description" required value={description} onChange={event => setDescription(event.target.value)} placeholder="Hospedagem anual" className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="expense-category" className="mb-1 block text-xs font-semibold text-slate-600">Categoria</label>
          <select id="expense-category" value={category} onChange={event => setCategory(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm">
            <option>Hospedagem</option><option>Domínio</option><option>Software</option><option>Marketing</option><option>Impostos</option><option>Outros</option>
          </select>
        </div>
        <div>
          <label htmlFor="expense-amount" className="mb-1 block text-xs font-semibold text-slate-600">Valor (R$)</label>
          <input id="expense-amount" required type="number" min="0.01" step="0.01" value={amount} onChange={event => setAmount(Number(event.target.value))} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label htmlFor="expense-due" className="mb-1 block text-xs font-semibold text-slate-600">Vencimento</label>
          <input id="expense-due" required type="date" value={dueDate} onChange={event => setDueDate(event.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" />
        </div>
        <div className="flex items-end">
          <button type="submit" className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"><Plus className="h-4 w-4" /> Adicionar despesa</button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h3 className="font-semibold text-slate-900">Despesas registradas</h3>
          <p className="text-sm text-slate-500">Pendente: <strong className="text-slate-900">{formatCurrency(pendingTotal)}</strong></p>
        </div>
        {expenses.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Nenhuma despesa cadastrada.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {expenses.slice().sort((a, b) => b.dueDate.localeCompare(a.dueDate)).map(expense => (
              <article key={expense.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-slate-900">{expense.description}</p>
                  <p className="mt-1 text-sm text-slate-500">{expense.category} · Vencimento {formatDate(expense.dueDate)}{expense.paidAt ? ` · Pago ${formatDate(expense.paidAt)}` : ''}</p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <div className="text-right">
                    <p className="font-semibold text-slate-900">{formatCurrency(expense.amount)}</p>
                    <p className={`text-xs font-medium ${expense.status === 'paid' ? 'text-emerald-700' : 'text-amber-700'}`}>{expense.status === 'paid' ? 'Pago' : 'Pendente'}</p>
                  </div>
                  {expense.status === 'pending' && <button type="button" onClick={() => markPaid(expense.id)} aria-label={`Marcar ${expense.description} como paga`} className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"><Check className="h-4 w-4" /></button>}
                  <button type="button" onClick={() => remove(expense.id)} aria-label={`Excluir ${expense.description}`} className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4" /></button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
