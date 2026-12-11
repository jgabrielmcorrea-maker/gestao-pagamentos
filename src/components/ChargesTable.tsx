import { useState, useEffect } from 'react';
import { Search, CheckCircle, MessageCircle, Trash2 } from 'lucide-react';
import { Charge, Config, Status, BILLING_TYPE_LABELS, STATUS_LABELS, STATUS_COLORS } from '../types';
import { chargesStorage, updateAllStatuses, formatCurrency, formatDate, formatWhatsApp, generateWhatsAppMessage } from '../utils';
import { addDays, format } from 'date-fns';

interface ChargesTableProps {
  config: Config;
  onChargesUpdate: () => void;
  chargesRevision: number;
}

export default function ChargesTable({ config, onChargesUpdate, chargesRevision }: ChargesTableProps) {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<Status | 'all'>('all');

  useEffect(() => {
    loadCharges();
  }, [chargesRevision]);

  const loadCharges = () => {
    const allCharges = updateAllStatuses(chargesStorage.get());
    setCharges(allCharges);
  };

  const handleMarkAsPaid = (charge: Charge) => {
    const allCharges = chargesStorage.get();
    const paidAt = new Date();
    const paidAtIso = paidAt.toISOString();
    const updatedCharges = allCharges.map(c => {
      if (c.id === charge.id) {
        return { ...c, status: 'paid' as Status, paidAt: paidAtIso };
      }
      return c;
    });

    if (charge.isRecurring) {
      const nextDueDate = format(addDays(paidAt, 30), 'yyyy-MM-dd');
      const recurringMonth = (charge.recurringMonth || 0) + 1;
      
      const nextCharge: Charge = {
        id: `${charge.parentId || charge.id}-monthly-${recurringMonth}`,
        clientName: charge.clientName,
        whatsapp: charge.whatsapp,
        billingType: charge.billingType,
        description: charge.description,
        dueDate: nextDueDate,
        status: 'pending',
        value: charge.monthlyValue || charge.value,
        monthlyValue: charge.monthlyValue,
        entryValue: charge.entryValue,
        isRecurring: true,
        recurringMonth,
        parentId: charge.parentId || charge.id,
        createdAt: paidAtIso,
      };
      
      updatedCharges.push(nextCharge);
    }

    chargesStorage.set(updatedCharges);
    loadCharges();
    onChargesUpdate();
  };

  const handleWhatsApp = (charge: Charge) => {
    const message = generateWhatsAppMessage(
      charge.clientName,
      charge.description,
      charge.value,
      charge.dueDate,
      config.pixKey
    );
    
    const whatsappNumber = formatWhatsApp(charge.whatsapp);
    const url = `https://wa.me/55${whatsappNumber}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleDelete = (chargeId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta cobrança?')) return;
    
    const allCharges = chargesStorage.get();
    const filteredCharges = allCharges.filter(c => c.id !== chargeId);
    chargesStorage.set(filteredCharges);
    loadCharges();
    onChargesUpdate();
  };

  const filteredCharges = charges.filter(charge => {
    const matchesSearch = charge.clientName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || charge.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const sortedCharges = [...filteredCharges].sort((a, b) => 
    new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()
  );

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      <div className="p-4 border-b">
        <h2 className="text-lg font-semibold text-gray-800 mb-4">Cobranças</h2>
        
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar por nome do cliente..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as Status | 'all')}
            className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Todos</option>
            <option value="pending">Pendentes</option>
            <option value="overdue">Atrasados</option>
            <option value="paid">Pagos</option>
          </select>
        </div>
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Cliente
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tipo
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Descrição
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Vencimento
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Valor
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Status
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Ações
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {sortedCharges.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-500">
                  Nenhuma cobrança encontrada
                </td>
              </tr>
            ) : (
              sortedCharges.map((charge) => (
                <tr key={charge.id} className="hover:bg-gray-50">
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{charge.clientName}</div>
                    <div className="text-sm text-gray-500">{charge.whatsapp}</div>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{BILLING_TYPE_LABELS[charge.billingType]}</div>
                    {charge.isRecurring && (
                      <div className="text-xs text-gray-500">Mês {charge.recurringMonth}</div>
                    )}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                    {charge.description}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(charge.dueDate)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {formatCurrency(charge.value)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-full ${STATUS_COLORS[charge.status]}`}>
                      {STATUS_LABELS[charge.status]}
                    </span>
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    {charge.status !== 'paid' && (
                      <>
                        <button
                          onClick={() => handleMarkAsPaid(charge)}
                          className="text-green-600 hover:text-green-900"
                          title="Dar Baixa"
                        >
                          <CheckCircle className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleWhatsApp(charge)}
                          className="text-green-500 hover:text-green-700"
                          title="Cobrar no WhatsApp"
                        >
                          <MessageCircle className="w-5 h-5" />
                        </button>
                      </>
                    )}
                    <button
                      onClick={() => handleDelete(charge.id)}
                      className="text-red-600 hover:text-red-900"
                      title="Excluir"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
