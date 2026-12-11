import { DollarSign, Clock, AlertCircle, TrendingUp } from 'lucide-react';
import { formatCurrency } from '../utils';

interface DashboardProps {
  totalReceived: number;
  toReceive: number;
  overdue: number;
  mrr: number;
}

export default function Dashboard({ totalReceived, toReceive, overdue, mrr }: DashboardProps) {
  const cards = [
    {
      title: 'Total Recebido',
      value: totalReceived,
      icon: DollarSign,
      color: 'bg-green-500',
      textColor: 'text-green-600',
    },
    {
      title: 'A Receber',
      value: toReceive,
      icon: Clock,
      color: 'bg-yellow-500',
      textColor: 'text-yellow-600',
    },
    {
      title: 'Atrasado',
      value: overdue,
      icon: AlertCircle,
      color: 'bg-red-500',
      textColor: 'text-red-600',
    },
    {
      title: 'MRR',
      value: mrr,
      icon: TrendingUp,
      color: 'bg-blue-500',
      textColor: 'text-blue-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.title} className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">{card.title}</p>
                <p className={`text-2xl font-bold ${card.textColor} mt-1`}>
                  {formatCurrency(card.value)}
                </p>
              </div>
              <div className={`${card.color} p-3 rounded-full`}>
                <Icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
