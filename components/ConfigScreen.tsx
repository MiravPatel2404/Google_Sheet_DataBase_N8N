import React, { useState } from 'react';
import { Database, Save } from 'lucide-react';

interface ConfigScreenProps {
  onSave: (url: string) => void;
}

export const ConfigScreen: React.FC<ConfigScreenProps> = ({ onSave }) => {
  const [url, setUrl] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url) onSave(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-slate-200 p-8">
        <div className="flex justify-center mb-6">
          <div className="p-4 bg-blue-50 rounded-full">
            <Database className="w-8 h-8 text-blue-600" />
          </div>
        </div>
        
        <h2 className="text-2xl font-bold text-center text-slate-800 mb-2">Connect to n8n</h2>
        <p className="text-center text-slate-500 mb-8">
          We couldn't detect a configured URL from your environment files. Please enter your n8n Webhook URL below to get started.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Webhook Base URL
            </label>
            <input
              type="url"
              required
              placeholder="https://your-n8n-instance.com/webhook/..."
              className="w-full px-4 py-3 rounded-lg border border-slate-300 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <p className="mt-2 text-xs text-slate-400">
              The URL should end before the endpoints (e.g. before /list, /add)
            </p>
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
          >
            <Save size={18} />
            Save Configuration
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-100">
          <p className="text-xs text-center text-slate-400">
            For automatic configuration, create a <code className="bg-slate-100 px-1 rounded text-slate-600">.env</code> file with 
            <br />
            <code className="text-blue-500">VITE_API_BASE_URL=https://...</code>
          </p>
        </div>
      </div>
    </div>
  );
};