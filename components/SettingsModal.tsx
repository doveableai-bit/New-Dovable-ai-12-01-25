import React, { useState, useEffect } from 'react';
import { XIcon } from './icons/Icons';

const GEMINI_API_KEY_STORAGE_KEY = 'doveable_gemini_api_key';
const GROQ_API_KEY_STORAGE_KEY = 'doveable_groq_api_key';
const EMERGENT_API_KEY_STORAGE_KEY = 'doveable_emergent_api_key';

export const SettingsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const [geminiKey, setGeminiKey] = useState('');
  const [groqKey, setGroqKey] = useState('');
  const [emergentKey, setEmergentKey] = useState('');

  useEffect(() => {
    if (isOpen) {
      setGeminiKey(localStorage.getItem(GEMINI_API_KEY_STORAGE_KEY) || '');
      setGroqKey(localStorage.getItem(GROQ_API_KEY_STORAGE_KEY) || '');
      setEmergentKey(localStorage.getItem(EMERGENT_API_KEY_STORAGE_KEY) || '');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    localStorage.setItem(GEMINI_API_KEY_STORAGE_KEY, geminiKey);
    localStorage.setItem(GROQ_API_KEY_STORAGE_KEY, groqKey);
    localStorage.setItem(EMERGENT_API_KEY_STORAGE_KEY, emergentKey);
    onClose();
    alert('API Keys saved! The page will now reload to apply changes.');
    window.location.reload();
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg">
        <div className="p-4 border-b flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-800">API Key Settings</h3>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100"><XIcon className="w-5 h-5 text-gray-600" /></button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">
            Provide your own API keys to use premium models. If no keys are provided, the app will use a free, rate-limited model. The app will prioritize models in this order: Groq, Gemini, Emergent.
          </p>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Groq API Key (Recommended for speed)</label>
            <input type="password" value={groqKey} onChange={(e) => setGroqKey(e.target.value)} placeholder="gsk_..." className="w-full p-2 border rounded-md" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Gemini API Key</label>
            <input type="password" value={geminiKey} onChange={(e) => setGeminiKey(e.target.value)} placeholder="AIza..." className="w-full p-2 border rounded-md" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Emergent API Key</label>
            <input type="password" value={emergentKey} onChange={(e) => setEmergentKey(e.target.value)} placeholder="sk-emergent-..." className="w-full p-2 border rounded-md" />
          </div>
        </div>
        <div className="p-4 bg-gray-50 border-t flex justify-end">
          <button onClick={handleSave} className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700">Save and Reload</button>
        </div>
      </div>
    </div>
  );
};
