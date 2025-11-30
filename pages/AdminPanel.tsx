
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
    Project, Learning, User, PaymentRequest, PaymentMethod, CoinRate, PaymentGateway, 
    AiApiKey, BackendIntegration, BackendServiceType, AdvertisementConfig, AdProvider, AdLocation
} from '../types';
import { learningService } from '../services/learningService';
import { supabaseService } from '../services/supabaseService';
import { 
    LogoutIcon, FolderIcon, LightbulbIcon, CoinsIcon, XIcon, CheckIcon, PencilIcon, UserIcon, 
    MegaphoneIcon, CogIcon, CpuChipIcon, ServerStackIcon, ChevronDownIcon, ChevronUpIcon, ExternalLinkIcon 
} from '../components/icons/Icons';

const PROJECTS_STORAGE_key = 'doveable_ai_projects';

const maskApiKey = (key: string | undefined): string => {
    if (!key) return '';
    if (key.length <= 8) return '****';
    return `${key.substring(0, 4)}...${key.substring(key.length - 4)}`;
}

const getInitialFormData = (type: BackendServiceType) => {
    const base = { purpose: '', type, enabled: true };
    switch (type) {
        case 'supabase': return { ...base, credentials: { url: '', anonKey: '' } };
        case 'firebase': return { ...base, credentials: { apiKey: '', authDomain: '', projectId: '', storageBucket: '', messagingSenderId: '', appId: '', measurementId: '' } };
        case 'mongodb': return { ...base, credentials: { uri: '' } };
        case 'cloudflare': return { ...base, credentials: { apiToken: '', accountId: '' } };
        case 'google-drive-oauth': return { ...base, credentials: { clientId: '', clientSecret: '', projectId: '' } };
        case 'google-drive-service': return { ...base, credentials: { privateKeyId: '', clientEmail: '', clientId: '', projectId: '' } };
        case 'google-sheets': return { ...base, credentials: { privateKeyId: '', clientEmail: '', clientId: '', projectId: '' } };
        default: return { ...base, credentials: {} };
    }
};

const serviceTypeLabels: Record<BackendServiceType, string> = {
    'supabase': 'Supabase',
    'firebase': 'Firebase',
    'mongodb': 'MongoDB',
    'cloudflare': 'Cloudflare',
    'google-drive-oauth': 'Google Drive (OAuth)',
    'google-drive-service': 'Google Drive (Service)',
    'google-sheets': 'Google Sheets',
};


export const AdminPanel: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
    const [activeTab, setActiveTab] = useState<'paymentRequests' | 'learnings' | 'projects' | 'users' | 'paymentMethods' | 'coinRates' | 'advertisement' | 'settings' | 'aiIntegration' | 'backendIntegration'>('paymentRequests');
    
    // Data states
    const [learnings, setLearnings] = useState<Learning[]>([]);
    const [projects, setProjects] = useState<Project[]>([]);
    const [users, setUsers] = useState<User[]>([]);
    const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
    const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
    const [coinRates, setCoinRates] = useState<CoinRate[]>([]);
    const [aiApiKeys, setAiApiKeys] = useState<AiApiKey[]>([]);
    const [backendIntegrations, setBackendIntegrations] = useState<BackendIntegration[]>([]);
    const [advertisementConfigs, setAdvertisementConfigs] = useState<AdvertisementConfig[]>([]);

    const [expandedIntegrationId, setExpandedIntegrationId] = useState<string | null>(null);
    const [newIntegrationType, setNewIntegrationType] = useState<BackendServiceType>('supabase');
    const [newIntegrationData, setNewIntegrationData] = useState<any>(getInitialFormData('supabase'));

    // Form states
    const [newAiKey, setNewAiKey] = useState({ provider: 'gemini' as AiApiKey['provider'], key: '', name: '' });
    const [newAdConfig, setNewAdConfig] = useState<{ provider: AdProvider, name: string, scriptOrCode: string, location: AdLocation }>({ 
        provider: 'google' as AdProvider, 
        name: '', 
        scriptOrCode: '',
        location: 'preview-footer'
    });

    // Editing states
    const [isEditingLearning, setIsEditingLearning] = useState<Learning | null>(null);
    const [editingContent, setEditingContent] = useState('');
    const [newLearningContent, setNewLearningContent] = useState('');
    const [editingRates, setEditingRates] = useState<CoinRate[]>([]);
    const [editingMethods, setEditingMethods] = useState<PaymentMethod[]>([]);
    
    const qrCodeInputRef = useRef<HTMLInputElement>(null);

    // Payment request verification state
    const [verifyingRequest, setVerifyingRequest] = useState<PaymentRequest | null>(null);
    const [coinsToAward, setCoinsToAward] = useState(0);
    const [setSubscriptionActive, setSetSubscriptionActive] = useState(true);

    const fetchData = useCallback(async () => {
        setLearnings((await learningService.getLearnings()).sort((a,b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
        setUsers(await supabaseService.getUsers());
        setPaymentRequests((await supabaseService.getPaymentRequests()).sort((a,b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()));
        const methods = await supabaseService.getPaymentMethods();
        setPaymentMethods(methods);
        setEditingMethods(JSON.parse(JSON.stringify(methods)));
        const rates = await supabaseService.getCoinRates();
        setCoinRates(rates);
        setEditingRates(JSON.parse(JSON.stringify(rates)));
        setAiApiKeys(await supabaseService.getAiApiKeys());
        setBackendIntegrations(await supabaseService.getBackendIntegrations());
        setAdvertisementConfigs(await supabaseService.getAdvertisementConfigs());

        try { const storedProjects = localStorage.getItem(PROJECTS_STORAGE_key); setProjects(storedProjects ? JSON.parse(storedProjects) : []); } catch (error) { console.error("Failed to load projects for admin:", error); setProjects([]); }
    }, []);

    useEffect(() => { fetchData(); }, [fetchData]);

    // Handlers
    const handleUpdateLearning = async () => { if (isEditingLearning && editingContent.trim()) { await learningService.updateLearning(isEditingLearning.id, editingContent); setIsEditingLearning(null); setEditingContent(''); fetchData(); } };
    const handleDeleteLearning = async (id: string) => { if (window.confirm('Are you sure?')) { await learningService.deleteLearning(id); fetchData(); } };
    const handleAddLearning = async (e: React.FormEvent) => { e.preventDefault(); if (newLearningContent.trim()) { await learningService.saveLearning(newLearningContent); setNewLearningContent(''); fetchData(); } };
    
    const handleStartVerification = (request: PaymentRequest) => {
        setVerifyingRequest(request);
        const plan = coinRates.find(r => r.plan === request.plan);
        setCoinsToAward(plan?.coins || 0);
        setSetSubscriptionActive(true);
    };

    const handleConfirmApproval = async () => {
        if (!verifyingRequest) return;
        await supabaseService.approvePaymentRequest(
            verifyingRequest.id,
            coinsToAward,
            setSubscriptionActive
        );
        setVerifyingRequest(null);
        fetchData();
    };

    const handleRejectRequest = async (request: PaymentRequest) => { if (window.confirm('Are you sure you want to reject this request?')) { await supabaseService.updatePaymentRequestStatus(request.id, 'rejected'); fetchData(); } };
    
    const handleToggleSubscription = async (user: User) => { const newStatus = user.subscriptionStatus === 'active' ? 'inactive' : 'active'; await supabaseService.updateUser(user.id, { subscriptionStatus: newStatus }); fetchData(); };
    const handleRatesChange = (plan: string, price: string) => { const newPrice = parseFloat(price); if (!isNaN(newPrice)) { setEditingRates(prev => prev.map(rate => rate.plan === plan ? {...rate, price: newPrice} : rate)); } };
    const handleSaveRates = async () => { await supabaseService.updateCoinRates(editingRates); fetchData(); alert('Coin rates updated!'); };
    
    const handleMethodsChange = (id: PaymentGateway, field: keyof PaymentMethod, value: string | boolean) => { 
        setEditingMethods(prev => prev.map(method => method.id === id ? {...method, [field]: value} : method)); 
    };
    
    const handleQrCodeUpload = (e: React.ChangeEvent<HTMLInputElement>, methodId: PaymentGateway) => { 
        const file = e.target.files?.[0]; 
        if (file) { 
            const reader = new FileReader(); 
            reader.onloadend = () => { 
                handleMethodsChange(methodId, 'qrCodeUrl', reader.result as string); 
            }; 
            reader.readAsDataURL(file); 
        } 
    };
    
    const handleSaveMethods = async () => { await supabaseService.updatePaymentMethods(editingMethods); fetchData(); alert('Payment methods updated!'); };
    
    const handleAddAiKey = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newAiKey.key.trim()) {
            const keyData: Omit<AiApiKey, 'id'> = {
                provider: newAiKey.provider,
                key: newAiKey.key,
                enabled: true,
            };

            if (newAiKey.provider === 'custom') {
                if (!newAiKey.name.trim()) {
                    alert("Please enter a name for the custom provider.");
                    return;
                }
                keyData.name = newAiKey.name.trim();
            }

            await supabaseService.addAiApiKey(keyData);
            setNewAiKey({ provider: 'gemini', key: '', name: '' });
            fetchData();
        }
    };

    const handleToggleAiKey = async (key: AiApiKey) => { await supabaseService.updateAiApiKey(key.id, { enabled: !key.enabled }); fetchData(); };
    const handleDeleteAiKey = async (id: string) => { if(window.confirm('Are you sure?')) { await supabaseService.deleteAiApiKey(id); fetchData(); } };
    const handleToggleIntegration = async (int: BackendIntegration) => { await supabaseService.updateBackendIntegration(int.id, { enabled: !int.enabled }); fetchData(); };
    const handleDeleteIntegration = async (id: string) => { if(window.confirm('Are you sure?')) { await supabaseService.deleteBackendIntegration(id); fetchData(); } };

    const handleNewIntegrationTypeChange = (type: BackendServiceType) => {
        setNewIntegrationType(type);
        setNewIntegrationData(getInitialFormData(type));
    };

    const handleIntegrationFormChange = (field: string, value: string) => {
        setNewIntegrationData((prev: any) => ({
            ...prev,
            credentials: {
                ...prev.credentials,
                [field]: value
            }
        }));
    };
    
    const handleAddIntegration = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newIntegrationData.purpose.trim()) {
            await supabaseService.addBackendIntegration(newIntegrationData);
            handleNewIntegrationTypeChange(newIntegrationType); // Reset form
            fetchData();
        }
    };

    const handleAddAdConfig = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newAdConfig.scriptOrCode.trim()) {
            alert('Ad Script or Code is required.');
            return;
        }
        if (newAdConfig.provider === 'custom' && !newAdConfig.name.trim()) {
            alert('Provider Name is required for custom providers.');
            return;
        }
        await supabaseService.addAdvertisementConfig({
            provider: newAdConfig.provider,
            name: newAdConfig.provider === 'custom' ? newAdConfig.name.trim() : undefined,
            scriptOrCode: newAdConfig.scriptOrCode.trim(),
            location: newAdConfig.location,
            enabled: true,
        });
        setNewAdConfig({ provider: 'google', name: '', scriptOrCode: '', location: 'preview-footer' });
        fetchData();
    };
    
    const handleToggleAdConfig = async (config: AdvertisementConfig) => {
        await supabaseService.updateAdvertisementConfig(config.id, { enabled: !config.enabled });
        fetchData();
    };
    
    const handleDeleteAdConfig = async (id: string) => {
        if (window.confirm('Are you sure you want to delete this ad configuration?')) {
            await supabaseService.deleteAdvertisementConfig(id);
            fetchData();
        }
    };
    
    const renderIntegrationFormFields = () => {
        const fields = Object.keys(newIntegrationData.credentials);
        return fields.map(field => (
            <div key={field}>
                <label className="block text-sm font-medium text-gray-700 capitalize">{field.replace(/([A-Z])/g, ' $1')}</label>
                <input
                    type="text"
                    value={newIntegrationData.credentials[field]}
                    onChange={e => handleIntegrationFormChange(field, e.target.value)}
                    className="mt-1 w-full p-2 border border-gray-300 rounded-md text-sm"
                    required
                />
            </div>
        ));
    };

    const renderIntegrationDetails = (integration: BackendIntegration) => (
        <div className="bg-gray-50 p-3 mt-2 rounded">
            <h5 className="font-semibold text-sm mb-2">Credentials</h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {Object.entries(integration.credentials).map(([key, value]) => (
                    <div key={key}>
                        <p className="font-medium text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}</p>
                        <p className="font-mono text-gray-800 break-all">{maskApiKey(value)}</p>
                    </div>
                ))}
            </div>
        </div>
    );
    
    const renderContent = () => {
        switch (activeTab) {
            case 'paymentRequests': return (
                <div className="bg-white p-4 rounded-lg border overflow-x-auto">
                    {paymentRequests.length > 0 ? (
                        <table className="min-w-full divide-y divide-gray-200">
                             <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Payment Method</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Screenshot</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subscription Plan</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Admin Action</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {paymentRequests.map(req => (
                                    <React.Fragment key={req.id}>
                                    <tr>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <div className="text-sm font-medium text-gray-900">{req.userName}</div>
                                            <div className="text-sm text-gray-500">{req.userEmail}</div>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm capitalize">{req.paymentMethod}</td>
                                        <td className="px-4 py-4">
                                            <a href={req.proofScreenshotUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center space-x-1">
                                                <span>View Proof</span>
                                                <ExternalLinkIcon className="w-4 h-4" />
                                            </a>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-900 capitalize">{req.plan.replace('-', ' ')}</div>
                                            <div className="text-sm text-gray-500">${req.amount}</div>
                                        </td>
                                         <td className="px-4 py-4 whitespace-nowrap">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                                req.status === 'approved' ? 'bg-green-100 text-green-800' : 
                                                req.status === 'rejected' ? 'bg-red-100 text-red-800' : 
                                                'bg-yellow-100 text-yellow-800'
                                            }`}>
                                                {req.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                                            {req.status === 'pending' ? (
                                                <div className="flex items-center space-x-2">
                                                    <button onClick={() => handleStartVerification(req)} className="px-3 py-1 bg-green-500 text-white text-xs font-semibold rounded-md hover:bg-green-600">Approve</button>
                                                    <button onClick={() => handleRejectRequest(req)} className="px-3 py-1 bg-red-500 text-white text-xs font-semibold rounded-md hover:bg-red-600">Reject</button>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 text-xs">Processed</span>
                                            )}
                                        </td>
                                    </tr>
                                    {verifyingRequest?.id === req.id && (
                                        <tr>
                                            <td colSpan={6} className="p-0">
                                                <div className="bg-green-50 p-4 border-2 border-green-200">
                                                    <h4 className="font-semibold text-green-800">Verify & Approve Request</h4>
                                                    <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                                                        <div className="space-y-2">
                                                            <div>
                                                                <label htmlFor="coins-to-award" className="block text-sm font-medium text-gray-700">Coins to Award</label>
                                                                <input
                                                                    id="coins-to-award"
                                                                    type="number"
                                                                    value={coinsToAward}
                                                                    onChange={(e) => setCoinsToAward(Number(e.target.value))}
                                                                    className="w-full p-2 border border-gray-300 rounded-md shadow-sm"
                                                                />
                                                            </div>
                                                            <div className="flex items-center space-x-2">
                                                                <label htmlFor="activate-sub" className="text-sm font-medium text-gray-700">Set Subscription to Active:</label>
                                                                <input
                                                                    id="activate-sub"
                                                                    type="checkbox"
                                                                    checked={setSubscriptionActive}
                                                                    onChange={(e) => setSetSubscriptionActive(e.target.checked)}
                                                                    className="h-4 w-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                                                                />
                                                            </div>
                                                        </div>
                                                        <div className="flex items-end justify-end space-x-2">
                                                            <button onClick={() => setVerifyingRequest(null)} className="px-4 py-2 bg-gray-200 text-sm rounded-md">Cancel</button>
                                                            <button onClick={handleConfirmApproval} className="px-4 py-2 bg-green-600 text-white text-sm rounded-md">Confirm Approval</button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                    </React.Fragment>
                                ))}
                            </tbody>
                        </table>
                    ) : ( <p className="text-center text-gray-500 py-8">No payment requests found.</p> )}
                </div>
            );
            case 'learnings': return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-4 rounded-lg border">
                        <h3 className="font-semibold mb-3">Add New Learning</h3>
                        <form onSubmit={handleAddLearning}>
                            <textarea value={newLearningContent} onChange={e => setNewLearningContent(e.target.value)} className="w-full p-2 border rounded-md" rows={4} placeholder="Enter new learning content..."></textarea>
                            <button type="submit" className="mt-2 px-4 py-2 bg-purple-600 text-white rounded-md">Add Learning</button>
                        </form>
                    </div>
                     <div className="bg-white p-4 rounded-lg border h-[60vh] overflow-y-auto">
                        <h3 className="font-semibold mb-3">Existing Learnings ({learnings.length})</h3>
                        <ul className="space-y-3">
                            {learnings.map(l => (
                                <li key={l.id} className="p-3 bg-gray-50 rounded-md">
                                    {isEditingLearning?.id === l.id ? (
                                        <>
                                            <textarea value={editingContent} onChange={e => setEditingContent(e.target.value)} className="w-full p-2 border rounded-md" rows={3}></textarea>
                                            <div className="mt-2 space-x-2">
                                                <button onClick={handleUpdateLearning} className="px-2 py-1 bg-green-500 text-white text-xs rounded">Save</button>
                                                <button onClick={() => setIsEditingLearning(null)} className="px-2 py-1 bg-gray-200 text-xs rounded">Cancel</button>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <p className="text-sm text-gray-700">{l.content}</p>
                                            <div className="mt-2 space-x-2">
                                                <button onClick={() => { setIsEditingLearning(l); setEditingContent(l.content);}} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">Edit</button>
                                                <button onClick={() => handleDeleteLearning(l.id)} className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded">Delete</button>
                                            </div>
                                        </>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            );
            case 'projects': return (
                <div className="bg-white p-4 rounded-lg border">
                    <h3 className="font-semibold mb-3">User Projects ({projects.length})</h3>
                     <div className="max-h-[70vh] overflow-y-auto">
                        <ul className="space-y-2">
                            {projects.map(p => (
                                <li key={p.id} className="p-3 bg-gray-50 rounded-md">
                                    <p className="font-medium text-sm">{p.name}</p>
                                    <p className="text-xs text-gray-500">Files: {p.files.length} | Last Saved: {new Date(p.savedAt).toLocaleString()}</p>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            );
            case 'users': return (
                <div className="bg-white p-4 rounded-lg border">
                    <h3 className="font-semibold mb-3">Manage Users ({users.length})</h3>
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Coins</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Subscription</th>
                                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                                </tr>
                            </thead>
                             <tbody className="bg-white divide-y divide-gray-200">
                                {users.map(u => (
                                    <tr key={u.id}>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm">{u.name}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm">{u.email}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm">{u.coins}</td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm">
                                            <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${u.subscriptionStatus === 'active' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>{u.subscriptionStatus}</span>
                                        </td>
                                        <td className="px-4 py-4 whitespace-nowrap text-sm">
                                            <button onClick={() => handleToggleSubscription(u)} className="px-2 py-1 bg-gray-200 text-xs rounded">{u.subscriptionStatus === 'active' ? 'Deactivate' : 'Activate'}</button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            );
             case 'paymentMethods': return (
                <div className="space-y-6">
                    {editingMethods.map(method => (
                        <div key={method.id} className="bg-white p-4 rounded-lg border">
                             <div className="flex justify-between items-center mb-4">
                                <h4 className="font-semibold text-lg capitalize">{method.name}</h4>
                                <div className="flex items-center space-x-2">
                                    <span className="text-sm text-gray-500">{method.enabled ? 'Enabled' : 'Disabled'}</span>
                                    <button onClick={() => handleMethodsChange(method.id, 'enabled', !method.enabled)} className={`w-12 h-6 rounded-full p-1 transition-colors ${method.enabled ? 'bg-purple-600' : 'bg-gray-300'}`}>
                                        <div className={`w-4 h-4 rounded-full bg-white transform transition-transform ${method.enabled ? 'translate-x-6' : ''}`}></div>
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Payment Details</label>
                                <textarea value={method.details} onChange={e => handleMethodsChange(method.id, 'details', e.target.value)} rows={3} className="w-full p-2 border rounded-md mt-1"></textarea>
                            </div>
                            {/* Enable QR Code upload for manual payment methods */}
                            {['jazzcash', 'easypaisa', 'payoneer'].includes(method.id) && (
                                <div className="mt-4">
                                    <label className="block text-sm font-medium text-gray-700">QR Code Image</label>
                                    <input 
                                        type="file" 
                                        accept="image/*" 
                                        onChange={(e) => handleQrCodeUpload(e, method.id)} 
                                        className="mt-1 text-sm" 
                                    />
                                    {method.qrCodeUrl && <img src={method.qrCodeUrl} alt="QR Code" className="w-24 h-24 mt-2 border object-contain bg-gray-50" />}
                                </div>
                            )}
                        </div>
                    ))}
                    <div className="flex justify-end">
                        <button onClick={handleSaveMethods} className="px-6 py-2 bg-purple-600 text-white rounded-md">Save All Changes</button>
                    </div>
                </div>
            );
            case 'coinRates': return (
                <div className="space-y-4">
                    {editingRates.map(rate => (
                        <div key={rate.id} className="bg-white p-4 rounded-lg border flex items-center justify-between">
                            <div className="flex-1">
                                <p className="font-semibold">{rate.name} ({rate.coins} coins)</p>
                                <p className="text-sm text-gray-500">{rate.description}</p>
                            </div>
                            <div className="w-32">
                                <label className="block text-sm font-medium text-gray-700">Price ($)</label>
                                <input type="number" value={rate.price} onChange={e => handleRatesChange(rate.plan, e.target.value)} className="w-full p-2 border rounded-md" />
                            </div>
                        </div>
                    ))}
                    <div className="flex justify-end">
                        <button onClick={handleSaveRates} className="px-6 py-2 bg-purple-600 text-white rounded-md">Save All Rates</button>
                    </div>
                </div>
            );
            case 'aiIntegration': return (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-4 rounded-lg border">
                        <h3 className="font-semibold mb-3">Add New AI Provider Key</h3>
                        <form onSubmit={handleAddAiKey} className="space-y-3">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Provider</label>
                                <select value={newAiKey.provider} onChange={e => setNewAiKey({...newAiKey, provider: e.target.value as any, name: ''})} className="w-full p-2 border rounded-md">
                                    <option value="gemini">Gemini</option>
                                    <option value="openai">OpenAI</option>
                                    <option value="groq">Groq</option>
                                    <option value="custom">Custom (OpenAI-compatible)</option>
                                </select>
                            </div>
                            {newAiKey.provider === 'custom' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Provider Name</label>
                                    <input type="text" value={newAiKey.name} onChange={e => setNewAiKey({...newAiKey, name: e.target.value})} className="w-full p-2 border rounded-md" placeholder="e.g., My Local LLM" />
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-medium text-gray-700">API Key</label>
                                <input type="password" value={newAiKey.key} onChange={e => setNewAiKey({...newAiKey, key: e.target.value})} className="w-full p-2 border rounded-md" placeholder="Enter key..." />
                            </div>
                            <button type="submit" className="px-4 py-2 bg-purple-600 text-white rounded-md">Add Key</button>
                        </form>
                    </div>
                    <div className="bg-white p-4 rounded-lg border h-[60vh] overflow-y-auto">
                        <h3 className="font-semibold mb-3">Saved API Keys ({aiApiKeys.length})</h3>
                        <ul className="space-y-2">
                            {aiApiKeys.map(key => (
                                <li key={key.id} className="p-3 bg-gray-50 rounded-md">
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <p className="font-medium text-sm capitalize">{key.name || key.provider}</p>
                                            <p className="text-xs text-gray-500 font-mono">{maskApiKey(key.key)}</p>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <button onClick={() => handleToggleAiKey(key)} className={`text-xs px-2 py-1 rounded-full ${key.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{key.enabled ? 'Enabled' : 'Disabled'}</button>
                                            <button onClick={() => handleDeleteAiKey(key.id)} className="p-1 hover:bg-red-100 rounded-full"><XIcon className="w-4 h-4 text-red-500"/></button>
                                        </div>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            );
            case 'backendIntegration': return (
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-4 rounded-lg border">
                        <h3 className="font-semibold mb-3">Add New Backend Service</h3>
                        <form onSubmit={handleAddIntegration} className="space-y-3">
                             <div>
                                <label className="block text-sm font-medium text-gray-700">Service Type</label>
                                <select value={newIntegrationType} onChange={e => handleNewIntegrationTypeChange(e.target.value as BackendServiceType)} className="w-full p-2 border rounded-md">
                                    {Object.entries(serviceTypeLabels).map(([key, label]) => (
                                        <option key={key} value={key}>{label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Purpose / Name</label>
                                <input type="text" value={newIntegrationData.purpose} onChange={e => setNewIntegrationData({...newIntegrationData, purpose: e.target.value})} className="w-full p-2 border rounded-md" placeholder="e.g., Main User Database" required />
                            </div>
                            <div className="space-y-2 pt-2 border-t">
                                {renderIntegrationFormFields()}
                            </div>
                            <button type="submit" className="px-4 py-2 bg-purple-600 text-white rounded-md">Add Integration</button>
                        </form>
                    </div>
                    <div className="bg-white p-4 rounded-lg border h-[70vh] overflow-y-auto">
                        <h3 className="font-semibold mb-3">Configured Integrations ({backendIntegrations.length})</h3>
                        <ul className="space-y-2">
                            {backendIntegrations.map(int => (
                                <li key={int.id} className="p-3 bg-gray-50 rounded-md">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <p className="font-medium text-sm">{int.purpose}</p>
                                            <p className="text-xs text-gray-500">{serviceTypeLabels[int.type]}</p>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <button onClick={() => handleToggleIntegration(int)} className={`text-xs px-2 py-1 rounded-full ${int.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>{int.enabled ? 'Enabled' : 'Disabled'}</button>
                                            <button onClick={() => handleDeleteIntegration(int.id)} className="p-1 hover:bg-red-100 rounded-full"><XIcon className="w-4 h-4 text-red-500"/></button>
                                            <button onClick={() => setExpandedIntegrationId(prev => prev === int.id ? null : int.id)} className="p-1">
                                                {expandedIntegrationId === int.id ? <ChevronUpIcon className="w-4 h-4"/> : <ChevronDownIcon className="w-4 h-4"/>}
                                            </button>
                                        </div>
                                    </div>
                                    {expandedIntegrationId === int.id && renderIntegrationDetails(int)}
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            );
             case 'advertisement': return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="bg-white p-4 rounded-lg border">
                        <h3 className="font-semibold mb-3">Add Ad Configuration</h3>
                        <form onSubmit={handleAddAdConfig} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                                <select 
                                    value={newAdConfig.location} 
                                    onChange={e => setNewAdConfig({...newAdConfig, location: e.target.value as AdLocation})} 
                                    className="w-full p-2 border rounded-md shadow-sm focus:ring-purple-500 focus:border-purple-500"
                                >
                                    <option value="preview-footer">Preview Footer (Banner)</option>
                                    <option value="sidebar-bottom">Sidebar Bottom (Square)</option>
                                    <option value="home-feed">Home Page Feed (Native)</option>
                                </select>
                                <p className="text-xs text-gray-500 mt-1">
                                    {newAdConfig.location === 'preview-footer' && "Appears below the website preview. Good for 728x90 leaderboards."}
                                    {newAdConfig.location === 'sidebar-bottom' && "Appears at the bottom of the left sidebar. Good for 300x250 squares."}
                                    {newAdConfig.location === 'home-feed' && "Appears between projects on the home page."}
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ad Provider</label>
                                <select value={newAdConfig.provider} onChange={e => setNewAdConfig({...newAdConfig, provider: e.target.value as AdProvider, name: ''})} className="w-full p-2 border rounded-md">
                                    <option value="google">Google AdSense</option>
                                    <option value="custom">Custom / Adstera / HTML</option>
                                </select>
                            </div>
                            
                            {newAdConfig.provider === 'custom' && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Provider Name</label>
                                    <input type="text" value={newAdConfig.name} onChange={e => setNewAdConfig({...newAdConfig, name: e.target.value})} className="w-full p-2 border rounded-md" placeholder="e.g., Adstera" />
                                </div>
                            )}
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Ad Script or Code</label>
                                <textarea 
                                    value={newAdConfig.scriptOrCode} 
                                    onChange={e => setNewAdConfig({...newAdConfig, scriptOrCode: e.target.value})} 
                                    className="w-full p-2 border rounded-md font-mono text-xs bg-gray-50" 
                                    rows={8} 
                                    placeholder={`<script src="//example.com/ad.js"></script>\n<div id="ad-container"></div>`}
                                ></textarea>
                                <p className="text-xs text-gray-500 mt-1">Paste the exact HTML/JS provided by your ad network.</p>
                            </div>
                            
                            <div className="pt-2">
                                <button type="submit" className="w-full px-4 py-2 bg-purple-600 text-white font-medium rounded-md hover:bg-purple-700 flex justify-center items-center">
                                    <span className="mr-2 text-xl">+</span> Add Ad Configuration
                                </button>
                            </div>
                        </form>
                    </div>
                     <div className="bg-white p-4 rounded-lg border h-[60vh] overflow-y-auto">
                        <h3 className="font-semibold mb-3">Saved Ad Configurations ({advertisementConfigs.length})</h3>
                        <div className="space-y-4">
                             {['preview-footer', 'sidebar-bottom', 'home-feed'].map((loc) => {
                                 const adsInLoc = advertisementConfigs.filter(a => a.location === loc);
                                 if (adsInLoc.length === 0) return null;
                                 return (
                                     <div key={loc}>
                                        <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 border-b pb-1">{loc.replace('-', ' ')}</h4>
                                        <ul className="space-y-2">
                                            {adsInLoc.map(config => (
                                                <li key={config.id} className="p-3 bg-gray-50 rounded-md border border-gray-100">
                                                    <div className="flex justify-between items-start">
                                                        <div>
                                                            <p className="font-medium text-sm text-gray-800">{config.name || config.provider}</p>
                                                            <p className="text-xs text-gray-500 font-mono truncate max-w-[200px]">{config.scriptOrCode.substring(0, 50)}...</p>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <button onClick={() => handleToggleAdConfig(config)} className={`text-xs px-2 py-1 rounded-full border transition-colors ${config.enabled ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-100 text-gray-500 border-gray-200'}`}>
                                                                {config.enabled ? 'Active' : 'Inactive'}
                                                            </button>
                                                            <button onClick={() => handleDeleteAdConfig(config.id)} className="p-1 hover:bg-red-100 rounded-full text-gray-400 hover:text-red-500"><XIcon className="w-4 h-4"/></button>
                                                        </div>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                     </div>
                                 );
                             })}
                             {advertisementConfigs.length === 0 && <p className="text-sm text-gray-500 text-center py-4">No ads configured.</p>}
                        </div>
                    </div>
                </div>
            );
            default: return null;
        }
    };

    const NavButton: React.FC<{ tab: typeof activeTab, icon: React.ReactNode, label: string }> = ({ tab, icon, label }) => (
        <button onClick={() => setActiveTab(tab)} className={`flex items-center w-full px-3 py-2.5 text-sm font-medium rounded-md transition-colors ${activeTab === tab ? 'bg-gray-700 text-white' : 'text-gray-300 hover:bg-gray-700/50 hover:text-white'}`}>
            {icon}
            <span className="ml-3">{label}</span>
        </button>
    );

    return (
        <div className="flex h-screen bg-gray-100 font-sans">
            <aside className="w-64 bg-gray-800 text-white flex flex-col flex-shrink-0">
                <div className="h-16 flex items-center justify-center px-4 border-b border-gray-700">
                    <h1 className="text-xl font-semibold text-white">Admin Panel</h1>
                </div>
                <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
                    <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Core</p>
                    <NavButton tab="paymentRequests" icon={<CoinsIcon className="w-5 h-5"/>} label="Payments" />
                    <NavButton tab="users" icon={<UserIcon className="w-5 h-5"/>} label="Users" />
                    <NavButton tab="projects" icon={<FolderIcon className="w-5 h-5"/>} label="Projects" />

                    <p className="px-3 pt-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Configuration</p>
                    <NavButton tab="paymentMethods" icon={<PencilIcon className="w-5 h-5"/>} label="Payment Methods" />
                    <NavButton tab="coinRates" icon={<CoinsIcon className="w-5 h-5"/>} label="Coin Rates" />
                    <NavButton tab="advertisement" icon={<MegaphoneIcon className="w-5 h-5"/>} label="Advertisement" />

                    <p className="px-3 pt-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Advanced</p>
                    <NavButton tab="learnings" icon={<LightbulbIcon className="w-5 h-5"/>} label="AI Learnings" />
                    <NavButton tab="aiIntegration" icon={<CpuChipIcon className="w-5 h-5"/>} label="AI Integration" />
                    <NavButton tab="backendIntegration" icon={<ServerStackIcon className="w-5 h-5"/>} label="Backend Services" />
                    <NavButton tab="settings" icon={<CogIcon className="w-5 h-5"/>} label="Global Settings" />
                </nav>
                 <div className="px-3 py-4 border-t border-gray-700">
                    <button onClick={onLogout} className="flex items-center w-full px-3 py-2.5 text-sm font-medium rounded-md text-gray-300 hover:bg-gray-700/50 hover:text-white">
                        <LogoutIcon className="w-5 h-5" />
                        <span className="ml-3">Logout</span>
                    </button>
                </div>
            </aside>
            <main className="flex-1 flex flex-col overflow-hidden">
                <header className="bg-white border-b border-gray-200 h-16 flex-shrink-0">
                     <div className="px-6 h-full flex items-center justify-between">
                         <h2 className="text-xl font-semibold text-gray-800 capitalize">
                            {activeTab.replace(/([A-Z])/g, ' $1')}
                         </h2>
                     </div>
                </header>
                <div className="flex-1 p-6 overflow-y-auto">
                    {renderContent()}
                </div>
            </main>
        </div>
    );
};
