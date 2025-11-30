
import React from 'react';

export const InsufficientCoinsModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onNavigateToSubscriptions: () => void;
}> = ({ isOpen, onClose, onNavigateToSubscriptions }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md text-center">
        <h2 className="text-xl font-bold mb-2">Insufficient Coins</h2>
        <p className="text-gray-600 mb-6">You don't have enough coins to generate a response. Please purchase more to continue building.</p>
        <div className="flex justify-center space-x-4">
            <button onClick={onClose} className="px-6 py-2 bg-gray-200 rounded-md">Maybe Later</button>
            <button onClick={onNavigateToSubscriptions} className="px-6 py-2 bg-purple-600 text-white rounded-md">Get Coins</button>
        </div>
      </div>
    </div>
  );
};
