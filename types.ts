
export interface FileNode {
  path: string;
  content: string;
}

export interface AiFileOperation {
  action: 'CREATE' | 'UPDATE' | 'DELETE';
  path: string;
  content?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model' | 'system';
  content: string;
  aiSummary?: string;
  commitMessage?: string;
  thoughtDuration?: number;
  editsMade?: number;
  generatedFiles?: { path: string, action: string }[];
  rollbackStateIndex?: number;
  rollbackLabel?: string;
  attachment?: {
    name: string;
    type: string;
    dataUrl: string;
  };
}

export interface AiLog {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'error' | 'success' | 'warning';
}

export type GenerationState = 'idle' | 'generating' | 'success' | 'error';

export interface DriveAccount {
  email: string;
  name: string;
  picture: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  files: FileNode[];
  savedAt: Date;
  chatHistory: ChatMessage[];
  srcDoc: string;
  history: Project[];
  freePromptUsed: boolean;
  supabase?: { url: string; anonKey: string };
  github?: { repoUrl: string };
  googleSheets?: any;
  branchedFrom?: { index: number; totalHistoryLength: number };
}

export interface User {
  id: string;
  name: string;
  email: string;
  coins: number;
  role: 'user' | 'admin';
  subscriptionStatus: 'active' | 'inactive' | 'past_due';
  plan: 'free' | 'pro' | 'enterprise';
}

export interface CoinRate {
    id: string;
    name: string;
    price: number;
    coins: number;
    description: string;
    isPopular: boolean;
    plan: string;
}

export interface Learning {
  id: string;
  content: string;
  createdAt: string;
}

export type PaymentGateway = 'jazzcash' | 'easypaisa' | 'stripe' | 'paypal' | 'payoneer';

export interface PaymentMethod {
  id: PaymentGateway;
  name: string;
  enabled: boolean;
  details: string;
  qrCodeUrl?: string;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  paymentMethod: PaymentGateway;
  proofScreenshotUrl: string;
  plan: 'starter-pack' | 'developer-pack' | 'agency-pack';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: string;
}

export interface AiApiKey {
    id: string;
    provider: 'gemini' | 'openai' | 'groq' | 'custom';
    name?: string; // for custom providers
    key: string;
    enabled: boolean;
}

export type BackendServiceType = 'supabase' | 'firebase' | 'mongodb' | 'cloudflare' | 'google-drive-oauth' | 'google-drive-service' | 'google-sheets';

export interface BackendIntegration {
    id: string;
    type: BackendServiceType;
    purpose: string;
    credentials: Record<string, string>;
    enabled: boolean;
}

export type AdProvider = 'google' | 'custom';
export type AdLocation = 'sidebar-bottom' | 'preview-footer' | 'home-feed';

export interface AdvertisementConfig {
    id: string;
    provider: AdProvider;
    name?: string; // for custom providers
    scriptOrCode: string;
    location: AdLocation;
    enabled: boolean;
}
