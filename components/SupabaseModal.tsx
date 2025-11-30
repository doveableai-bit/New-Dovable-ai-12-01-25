
import React, { useState } from 'react';
import { XIcon } from './icons/Icons';

export const SupabaseModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConnect: (details: { url: string; anonKey: string; }) => void;
}> = ({ isOpen, onClose, onConnect }) => {
  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [showKey, setShowKey] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim() && anonKey.trim()) {
        onConnect({ url, anonKey });
        onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
    }}>
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md relative" onClick={e => e.stopPropagation()}>
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-500 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100">
            <XIcon className="w-5 h-5" />
        </button>
        <h2 className="text-xl font-bold mb-4">Connect to Supabase</h2>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4 mb-6">
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Project URL</label>
                <input 
                    type="url" 
                    value={url} 
                    onChange={(e) => setUrl(e.target.value)} 
                    placeholder="https://your-project.supabase.co" 
                    className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none" 
                    required 
                    autoFocus
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Anon Key</label>
                <div className="relative">
                    <input 
                        type={showKey ? "text" : "password"} 
                        value={anonKey} 
                        onChange={(e) => setAnonKey(e.target.value)} 
                        placeholder="eyJh..." 
                        className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-green-500 focus:outline-none pr-12" 
                        required 
                    />
                    <button 
                        type="button"
                        onClick={() => setShowKey(!showKey)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 text-xs font-medium px-2 py-1"
                    >
                        {showKey ? 'Hide' : 'Show'}
                    </button>
                </div>
            </div>
          </div>
          <div className="flex justify-end space-x-2">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition-colors">Connect</button>
          </div>
        </form>
      </div>
    </div>
  );
};
