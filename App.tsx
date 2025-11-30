
import React, { useState, useEffect } from 'react';
import HomePage from './pages/HomePage';
import { WebsiteBuilder } from './pages/WebsiteBuilder';
import { AdminPanel } from './pages/AdminPanel';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { SubscriptionModal } from './components/SubscriptionModal';
import { User } from './types';

const USER_STORAGE_KEY = 'doveable_ai_user';

const loadUserFromStorage = (): User => {
    try {
        const storedUser = localStorage.getItem(USER_STORAGE_KEY);
        if (storedUser) return JSON.parse(storedUser);
    } catch (error) { console.error("Failed to load user data:", error); }
    return { 
        id: 'default-user', name: 'User Name', email: 'user@example.com', 
        coins: 100, role: 'user', subscriptionStatus: 'inactive', plan: 'free',
    };
};

const saveUserToStorage = (user: User) => {
    try {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } catch (error) { console.error("Failed to save user data:", error); }
};

export default function App() {
  const [page, setPage] = useState('home'); // 'home', 'dashboard', 'adminLogin', or 'admin'
  const [initialPrompt, setInitialPrompt] = useState<string | null>(null);
  const [user, setUser] = useState<User>(loadUserFromStorage);
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false);

  useEffect(() => {
    saveUserToStorage(user);
  }, [user]);

  const handleStartBuilding = (prompt?: string) => {
    setInitialPrompt(prompt || null);
    setPage('dashboard');
  };

  const onPromptConsumed = () => {
    setInitialPrompt(null);
  };

  const navigateToHome = () => setPage('home');
  const navigateToAdminLogin = () => setPage('adminLogin');
  const navigateToAdminDashboard = () => setPage('admin');

  const navigateToSubscriptions = () => {
    setIsSubscriptionModalOpen(true);
  };
  
  const handlePurchaseSuccess = (coinsAdded: number) => {
    setUser(prevUser => ({ ...prevUser, coins: prevUser.coins + coinsAdded }));
  };

  if (page === 'home') {
    return <HomePage onStartBuilding={handleStartBuilding} onNavigateToAdmin={navigateToAdminLogin} />;
  }
  
  if (page === 'adminLogin') {
    return <AdminLoginPage onLoginSuccess={navigateToAdminDashboard} onNavigateHome={navigateToHome} />;
  }
  
  if (page === 'admin') {
    return <AdminPanel onLogout={navigateToHome} />;
  }

  return (
    <>
      <WebsiteBuilder
        user={user}
        setUser={setUser}
        onNavigateHome={navigateToHome}
        onNavigateToSubscriptions={navigateToSubscriptions}
        onNavigateToAdmin={navigateToAdminLogin}
        initialPrompt={initialPrompt}
        onPromptConsumed={onPromptConsumed}
      />
      <SubscriptionModal
        isOpen={isSubscriptionModalOpen}
        onClose={() => setIsSubscriptionModalOpen(false)}
        onPurchaseSuccess={handlePurchaseSuccess}
        user={user}
      />
    </>
  );
}
