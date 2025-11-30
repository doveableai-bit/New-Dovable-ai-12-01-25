
import React, { useState } from 'react';
import { XIcon } from './icons/Icons';

export const GitHubModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConnect: (details: { token: string; }) => void;
}> = ({ isOpen, onClose, onConnect }) => {
  const [token, setToken] = useState('');
  const [showToken, setShowToken] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (token.trim()) {
        onConnect({ token });
        setToken(''); // Clear after submit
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
        <h2 className="text-xl font-bold mb-4">Connect to GitHub</h2>
        <form onSubmit={handleSubmit}>
          <p className="text-sm text-gray-600 mb-4">Enter your GitHub Personal Access Token to create a new repository for this project.</p>
          <div className="relative mb-6">
            <input 
                type={showToken ? "text" : "password"} 
                value={token} 
                onChange={(e) => setToken(e.target.value)} 
                placeholder="ghp_..." 
                className="w-full p-2 border border-gray-300 rounded focus:ring-2 focus:ring-purple-500 focus:outline-none pr-12" 
                autoFocus
                autoComplete="off"
            />
            <button 
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 text-xs font-medium px-2 py-1"
            >
                {showToken ? 'Hide' : 'Show'}
            </button>
          </div>
          <div className="flex justify-end space-x-2">
            <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-gray-900 text-white rounded hover:bg-gray-800 transition-colors">Connect</button>
          </div>
        </form>
      </div>
    </div>
  );
};
