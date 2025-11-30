
import { Project, CoinRate, User, PaymentRequest, PaymentMethod, AiApiKey, BackendIntegration, AdvertisementConfig } from '../types';

// Storage Keys
const AD_CONFIGS_STORAGE_KEY = 'doveable_ai_ad_configs';
const PAYMENT_METHODS_STORAGE_KEY = 'doveable_ai_payment_methods';
const COIN_RATES_STORAGE_KEY = 'doveable_ai_coin_rates';

// Mock Data
const mockUsers: User[] = [
    { id: 'user-1', name: 'Alice', email: 'alice@example.com', coins: 500, role: 'user', subscriptionStatus: 'active', plan: 'pro' },
    { id: 'user-2', name: 'Bob', email: 'bob@example.com', coins: 10, role: 'user', subscriptionStatus: 'inactive', plan: 'free' },
];

const mockPaymentRequests: PaymentRequest[] = [
    { id: 'req-1', userId: 'user-2', userName: 'Bob', userEmail: 'bob@example.com', paymentMethod: 'jazzcash', proofScreenshotUrl: 'https://via.placeholder.com/150', plan: 'developer-pack', amount: 10, status: 'pending', submittedAt: new Date().toISOString() },
    { id: 'req-2', userId: 'user-1', userName: 'Alice', userEmail: 'alice@example.com', paymentMethod: 'easypaisa', proofScreenshotUrl: 'https://via.placeholder.com/150', plan: 'starter-pack', amount: 5, status: 'approved', submittedAt: new Date(Date.now() - 86400000).toISOString() },
];

let mockPaymentMethods: PaymentMethod[] = [
    { id: 'jazzcash', name: 'JazzCash', enabled: true, details: 'Account: 03001234567\nName: John Doe', qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=03001234567' },
    { id: 'easypaisa', name: 'Easypaisa', enabled: true, details: 'Account: 03007654321\nName: Jane Doe', qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=03007654321' },
    { id: 'payoneer', name: 'Payoneer', enabled: true, details: 'Email: user@example.com\nName: John Doe', qrCodeUrl: '' },
    { id: 'stripe', name: 'Stripe', enabled: false, details: 'Credit/Debit Card' },
    { id: 'paypal', name: 'PayPal', enabled: false, details: 'paypal.me/youraccount' },
];

let mockCoinRates: CoinRate[] = [
    { id: '1', name: 'Starter Pack', price: 5, coins: 500, description: 'Perfect for small projects.', isPopular: false, plan: 'starter-pack' },
    { id: '2', name: 'Developer Pack', price: 10, coins: 1200, description: 'Best value for frequent users.', isPopular: true, plan: 'developer-pack' },
    { id: '3', name: 'Agency Pack', price: 25, coins: 3000, description: 'For power users and teams.', isPopular: false, plan: 'agency-pack' },
];

const mockAiApiKeys: AiApiKey[] = [];
const mockBackendIntegrations: BackendIntegration[] = [];
let mockAdConfigs: AdvertisementConfig[] = [
    // Example Initial Ad
    {
        id: 'ad-1',
        provider: 'custom',
        name: 'Example Sidebar Ad',
        scriptOrCode: '<div style="background:#f3f4f6; width:100%; height:100%; display:flex; align-items:center; justify-content:center; color:#9ca3af; font-size:10px;">Ad Space</div>',
        location: 'sidebar-bottom',
        enabled: true
    },
    {
        id: 'ad-2',
        provider: 'custom',
        name: 'Example Footer Banner',
        scriptOrCode: '<div style="background:#e5e7eb; width:728px; height:90px; display:flex; align-items:center; justify-content:center; color:#6b7280; font-size:12px; border:1px dashed #9ca3af; margin:0 auto;">728x90 Banner Ad Space</div>',
        location: 'preview-footer',
        enabled: true
    }
];

// Initialize Data from LocalStorage
try {
    const storedAds = localStorage.getItem(AD_CONFIGS_STORAGE_KEY);
    if (storedAds) mockAdConfigs = JSON.parse(storedAds);

    const storedMethods = localStorage.getItem(PAYMENT_METHODS_STORAGE_KEY);
    if (storedMethods) mockPaymentMethods = JSON.parse(storedMethods);

    const storedRates = localStorage.getItem(COIN_RATES_STORAGE_KEY);
    if (storedRates) mockCoinRates = JSON.parse(storedRates);
} catch (e) { 
    console.error("Failed to load mock data from storage", e); 
}


export const supabaseService = {
  connect: async (details: { url: string; anonKey: string; }) => {
    console.log('Connecting to Supabase with', details);
    await new Promise(res => setTimeout(res, 1000));
  },
  saveProject: async (project: Project) => {
    console.log(`'Saving' project ${project.name} to Supabase.`);
    await new Promise(res => setTimeout(res, 1000));
  },
  getCoinRates: async (): Promise<CoinRate[]> => {
    console.log('Fetching coin rates...');
    await new Promise(res => setTimeout(res, 500));
    return mockCoinRates;
  },
    // New Methods for Admin Panel
  getUsers: async (): Promise<User[]> => {
    console.log('Fetching users...');
    await new Promise(res => setTimeout(res, 500));
    return mockUsers;
  },
  getPaymentRequests: async (): Promise<PaymentRequest[]> => {
    console.log('Fetching payment requests...');
    await new Promise(res => setTimeout(res, 500));
    return mockPaymentRequests;
  },
  getPaymentMethods: async (): Promise<PaymentMethod[]> => {
    console.log('Fetching payment methods...');
    await new Promise(res => setTimeout(res, 500));
    return mockPaymentMethods;
  },
  updateCoinRates: async (rates: CoinRate[]): Promise<void> => {
    console.log('Updating coin rates:', rates);
    mockCoinRates = rates;
    localStorage.setItem(COIN_RATES_STORAGE_KEY, JSON.stringify(mockCoinRates));
    await new Promise(res => setTimeout(res, 500));
  },
  updatePaymentMethods: async (methods: PaymentMethod[]): Promise<void> => {
    console.log('Updating payment methods:', methods);
    mockPaymentMethods = methods;
    localStorage.setItem(PAYMENT_METHODS_STORAGE_KEY, JSON.stringify(mockPaymentMethods));
    await new Promise(res => setTimeout(res, 500));
  },
  approvePaymentRequest: async (requestId: string, coins: number, activateSub: boolean): Promise<void> => {
    console.log(`Approving request ${requestId}, awarding ${coins} coins. Activate subscription: ${activateSub}`);
    const req = mockPaymentRequests.find(r => r.id === requestId);
    if (req) req.status = 'approved';
    await new Promise(res => setTimeout(res, 500));
  },
  updatePaymentRequestStatus: async (requestId: string, status: 'approved' | 'rejected'): Promise<void> => {
    console.log(`Updating request ${requestId} status to ${status}`);
    const req = mockPaymentRequests.find(r => r.id === requestId);
    if (req) req.status = status;
    await new Promise(res => setTimeout(res, 500));
  },
  updateUser: async (userId: string, updates: Partial<User>): Promise<void> => {
    console.log(`Updating user ${userId} with:`, updates);
    await new Promise(res => setTimeout(res, 500));
  },
  // New method for submitting requests from user side
  submitPaymentRequest: async (details: { userId: string, userName: string, userEmail: string, amount: number, plan: string, paymentMethod: string, proofFile: File }): Promise<void> => {
    console.log('Submitting payment request...', details);
    
    // Convert file to base64 for mock storage
    const getBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = error => reject(error);
        });
    };
    
    const screenshotUrl = await getBase64(details.proofFile);

    const newRequest: PaymentRequest = {
        id: crypto.randomUUID(),
        userId: details.userId,
        userName: details.userName,
        userEmail: details.userEmail,
        amount: details.amount,
        plan: details.plan as any,
        paymentMethod: details.paymentMethod as any,
        proofScreenshotUrl: screenshotUrl,
        status: 'pending',
        submittedAt: new Date().toISOString()
    };

    mockPaymentRequests.unshift(newRequest);
    await new Promise(res => setTimeout(res, 1000));
  },
  getAiApiKeys: async (): Promise<AiApiKey[]> => {
    console.log('Fetching AI API keys...');
    return mockAiApiKeys;
  },
  addAiApiKey: async (keyData: Omit<AiApiKey, 'id'>): Promise<void> => {
    console.log('Adding AI API key:', keyData);
    mockAiApiKeys.push({ ...keyData, id: crypto.randomUUID() });
  },
  updateAiApiKey: async (id: string, updates: Partial<AiApiKey>): Promise<void> => {
    console.log(`Updating AI API key ${id}:`, updates);
    const key = mockAiApiKeys.find(k => k.id === id);
    if (key) Object.assign(key, updates);
  },
  deleteAiApiKey: async (id: string): Promise<void> => {
    console.log(`Deleting AI API key ${id}`);
    const index = mockAiApiKeys.findIndex(k => k.id === id);
    if (index !== -1) mockAiApiKeys.splice(index, 1);
  },
  getBackendIntegrations: async (): Promise<BackendIntegration[]> => {
    console.log('Fetching backend integrations...');
    return mockBackendIntegrations;
  },
  addBackendIntegration: async (integrationData: Omit<BackendIntegration, 'id'>): Promise<void> => {
    console.log('Adding backend integration:', integrationData);
    mockBackendIntegrations.push({ ...integrationData, id: crypto.randomUUID() });
  },
  updateBackendIntegration: async (id: string, updates: Partial<BackendIntegration>): Promise<void> => {
    console.log(`Updating backend integration ${id}:`, updates);
    const int = mockBackendIntegrations.find(i => i.id === id);
    if (int) Object.assign(int, updates);
  },
  deleteBackendIntegration: async (id: string): Promise<void> => {
    console.log(`Deleting backend integration ${id}`);
    const index = mockBackendIntegrations.findIndex(i => i.id === id);
    if (index !== -1) mockBackendIntegrations.splice(index, 1);
  },
  getAdvertisementConfigs: async (): Promise<AdvertisementConfig[]> => {
    console.log('Fetching ad configs...');
    return mockAdConfigs;
  },
  addAdvertisementConfig: async (configData: Omit<AdvertisementConfig, 'id'>): Promise<void> => {
    console.log('Adding ad config:', configData);
    mockAdConfigs.push({ ...configData, id: crypto.randomUUID() });
    localStorage.setItem(AD_CONFIGS_STORAGE_KEY, JSON.stringify(mockAdConfigs));
  },
  updateAdvertisementConfig: async (id: string, updates: Partial<AdvertisementConfig>): Promise<void> => {
    console.log(`Updating ad config ${id}:`, updates);
    const conf = mockAdConfigs.find(c => c.id === id);
    if (conf) {
        Object.assign(conf, updates);
        localStorage.setItem(AD_CONFIGS_STORAGE_KEY, JSON.stringify(mockAdConfigs));
    }
  },
  deleteAdvertisementConfig: async (id: string): Promise<void> => {
    console.log(`Deleting ad config ${id}`);
    const index = mockAdConfigs.findIndex(c => c.id === id);
    if (index !== -1) {
        mockAdConfigs.splice(index, 1);
        localStorage.setItem(AD_CONFIGS_STORAGE_KEY, JSON.stringify(mockAdConfigs));
    }
  }
};
