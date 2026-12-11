import { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { Config, DEFAULT_CONFIG } from '../types';
import { configStorage } from '../utils';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfigChange: (config: Config) => void;
}

export default function ConfigModal({ isOpen, onClose, onConfigChange }: ConfigModalProps) {
  const [config, setConfig] = useState<Config>(DEFAULT_CONFIG);

  useEffect(() => {
    if (isOpen) {
      setConfig(configStorage.get());
    }
  }, [isOpen]);

  const handleSave = () => {
    configStorage.set(config);
    onConfigChange(config);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-xl font-semibold text-gray-800">Configurações</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Chave Pix
            </label>
            <input
              type="text"
              value={config.pixKey}
              onChange={(e) => setConfig({ ...config, pixKey: e.target.value })}
              placeholder="Sua chave Pix (CPF, e-mail, telefone ou chave aleatória)"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Valor Padrão da Taxa Fixa (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={config.defaultEntryValue}
              onChange={(e) => setConfig({ ...config, defaultEntryValue: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Valor Padrão de Mensalidade (R$)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={config.defaultMonthlyValue}
              onChange={(e) => setConfig({ ...config, defaultMonthlyValue: parseFloat(e.target.value) || 0 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
        
        <div className="flex justify-end gap-2 p-4 border-t">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            Salvar
          </button>
        </div>
      </div>
    </div>
  );
}
