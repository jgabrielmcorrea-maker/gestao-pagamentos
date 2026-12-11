import { useState, useEffect } from 'react';
import { Settings, Users, Wallet } from 'lucide-react';
import ConfigModal from './components/ConfigModal';
import ClientsModal from './components/ClientsModal';
import Dashboard from './components/Dashboard';
import ChargeForm from './components/ChargeForm';
import ChargesTable from './components/ChargesTable';
import MonthlyReports from './components/MonthlyReports';
import { Config, DEFAULT_CONFIG } from './types';
import { configStorage, chargesStorage, updateAllStatuses, calculateKPIs } from './utils';

function App() {
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);
  const [isConfigModalOpen, setIsConfigModalOpen] = useState(false);
  const [isClientsModalOpen, setIsClientsModalOpen] = useState(false);
  const [chargesRevision, setChargesRevision] = useState(0);
  const [clientsRevision, setClientsRevision] = useState(0);

  useEffect(() => {
    setConfig(configStorage.get());
  }, []);

  const handleConfigChange = (newConfig: Config) => {
    setConfig(newConfig);
  };

  const handleChargesUpdate = () => {
    setChargesRevision(prev => prev + 1);
  };

  const handleClientsUpdate = () => {
    setClientsRevision(prev => prev + 1);
  };

  const kpis = calculateKPIs(updateAllStatuses(chargesStorage.get()));

  return (
    <div className="min-h-screen bg-gray-100">
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Wallet className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Gestão Financeira</h1>
                <p className="text-sm text-gray-500">Agência de Criação de Sites</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsClientsModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                <Users className="w-5 h-5 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Clientes</span>
              </button>
              <button
                onClick={() => setIsConfigModalOpen(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
              >
                <Settings className="w-5 h-5 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Configurações</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Dashboard
          totalReceived={kpis.totalReceived}
          toReceive={kpis.toReceive}
          overdue={kpis.overdue}
          mrr={kpis.mrr}
        />

        <MonthlyReports
          chargesRevision={chargesRevision}
          clientsRevision={clientsRevision}
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <ChargeForm
              config={config}
              onChargeCreated={handleChargesUpdate}
              clientsRevision={clientsRevision}
              onClientsUpdate={handleClientsUpdate}
            />
          </div>
          
          <div className="lg:col-span-2">
            <ChargesTable
              config={config}
              onChargesUpdate={handleChargesUpdate}
              chargesRevision={chargesRevision}
            />
          </div>
        </div>
      </main>

      <ConfigModal
        isOpen={isConfigModalOpen}
        onClose={() => setIsConfigModalOpen(false)}
        onConfigChange={handleConfigChange}
      />
      <ClientsModal
        isOpen={isClientsModalOpen}
        onClose={() => setIsClientsModalOpen(false)}
        clientsRevision={clientsRevision}
        defaultMonthlyValue={config.defaultMonthlyValue}
        onClientsUpdate={handleClientsUpdate}
      />
    </div>
  );
}

export default App;
