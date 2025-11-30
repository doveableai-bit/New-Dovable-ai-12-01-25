
import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { MainPanel } from '../components/PreviewPanel';
import { FileNode, ChatMessage, AiLog, GenerationState, DriveAccount, Project, User, CoinRate } from '../types';
import { generateWebsite } from '../services/aiService';
import { googleDriveService } from '../services/googleDriveService';
import { supabaseService } from '../services/supabaseService';
import { githubService } from '../services/githubService';
import { learningService } from '../services/learningService';
import { MyProjectsModal } from '../components/MyProjectsModal';
import { SupabaseModal } from '../components/SupabaseModal';
import { GitHubModal } from '../components/GitHubModal';
import { 
    CoinsIcon, NewProjectIcon, HomeIcon, 
    CogIcon, FolderIcon, LogoutIcon, PencilIcon, ArrowDownTrayIcon,
    ArrowsPointingOutIcon, ComputerDesktopIcon, DeviceTabletIcon, DevicePhoneMobileIcon, CodeBracketIcon,
    MenuIcon, XIcon, RocketIcon, GitHubIcon, SupabaseIcon, CheckIcon, RefreshIcon, UserIcon
} from '../components/icons/Icons';
import LeftPanel from '../components/Sidebar';
import { InsufficientCoinsModal } from '../components/InsufficientCoinsModal';
import { AdDisplay } from '../components/AdDisplay';
import { SettingsModal } from '../components/SettingsModal';

declare var JSZip: any;

const PROJECTS_STORAGE_KEY = 'doveable_ai_projects';

const initialMessages: ChatMessage[] = [
    {
        id: crypto.randomUUID(),
        role: 'model',
        content: "Hello! I'm Doveable AI.\n\nDescribe the website you want to build. I can create and edit multiple files like HTML, CSS, and JavaScript to bring your ideas to life.",
    }
];

// Helper to resolve relative paths
const resolvePath = (basePath: string, relativePath: string): string => {
    if (relativePath.startsWith('/') || relativePath.startsWith('http')) return relativePath;
    
    const stack = basePath.split('/');
    stack.pop(); // Remove current filename to get directory
    
    const parts = relativePath.split('/');
    for (const part of parts) {
        if (part === '.' || part === '') continue;
        if (part === '..') {
            if (stack.length > 0) stack.pop();
        } else {
            stack.push(part);
        }
    }
    return stack.join('/');
};

const constructSrcDoc = (files: FileNode[], currentPath: string): string => {
  let htmlFile = files.find(f => f.path === currentPath);
  
  // Fallback if specific file not found, but try to be smart about index
  if (!htmlFile && currentPath === 'index.html') {
      htmlFile = files.find(f => f.path === 'public/index.html');
  }

  if (!htmlFile) {
      // If the exact path is missing, check if it's a directory request -> try index.html in that dir
      if (!currentPath.endsWith('.html')) {
           const potentialIndex = currentPath.endsWith('/') ? `${currentPath}index.html` : `${currentPath}/index.html`;
           htmlFile = files.find(f => f.path === potentialIndex);
      }
  }

  if (!htmlFile) {
    return `<html><body style="font-family: sans-serif; padding: 20px; text-align: center; color: #666;">
        <h2>404: Not Found</h2>
        <p>The file <strong>${currentPath}</strong> does not exist in the project.</p>
        <p>Available files:</p>
        <ul style="list-style: none; padding: 0;">${files.filter(f => f.path.endsWith('.html')).map(f => `<li>${f.path}</li>`).join('')}</ul>
    </body></html>`;
  }

  let processedHtml = htmlFile.content;
  
  // Inject Navigation Script
  const navigationScript = `
    <script>
      (function() {
        // Intercept clicks on links
        document.addEventListener('click', function(e) {
          const link = e.target.closest('a');
          if (link) {
            const href = link.getAttribute('href');
            if (href && !href.startsWith('http') && !href.startsWith('//') && !href.startsWith('#') && !href.startsWith('mailto:') && !href.startsWith('tel:')) {
              e.preventDefault();
              window.parent.postMessage({ type: 'NAVIGATE', path: href }, '*');
            }
          }
        });
        
        // Handle console logs to parent
        const originalLog = console.log;
        console.log = function(...args) {
            originalLog.apply(console, args);
            // window.parent.postMessage({ type: 'CONSOLE_LOG', args }, '*'); // Optional: for debugging
        };
      })();
    </script>
  `;

  // Inject script before closing body or at end
  if (processedHtml.includes('</body>')) {
      processedHtml = processedHtml.replace('</body>', `${navigationScript}</body>`);
  } else {
      processedHtml += navigationScript;
  }

  const replaceResourcePaths = (regex: RegExp, replacementFn: (content: string, match: string) => string) => {
    processedHtml = processedHtml.replace(regex, (match, path) => {
      // Ignore external links
      if (path.startsWith('http') || path.startsWith('//')) return match;
      
      const fullPath = resolvePath(currentPath, path);
      const file = files.find(f => f.path === fullPath);
      
      if (file) return replacementFn(file.content, match);
      
      console.warn(`[Preview] Could not find local file: ${fullPath} (requested from ${currentPath})`);
      return match;
    });
  };

  // 1. Inline Scripts
  replaceResourcePaths(/<script[^>]+src="([^"]+)"[^>]*><\/script>/g, (content) => `<script type="module">${content}</script>`);
  
  // 2. Inline Styles
  replaceResourcePaths(/<link[^>]+href="([^"]+\.css)"[^>]*>/g, (content) => `<style>${content}</style>`);
  
  // 3. Inline Images (SVG specifically, as we have text content. For binary we'd need base64 logic, but SVG is common in AI code gen)
  replaceResourcePaths(/<img[^>]+src="([^"]+\.svg)"[^>]*>/g, (content, match) => {
      const base64 = btoa(content);
      return match.replace(/src="[^"]+"/, `src="data:image/svg+xml;base64,${base64}"`); 
  });

  return processedHtml;
};

const loadProjectsFromStorage = (): Project[] => {
    try {
        const storedData = localStorage.getItem(PROJECTS_STORAGE_KEY);
        if (storedData) {
            return JSON.parse(storedData).map((project: any) => ({
                ...project,
                savedAt: new Date(project.savedAt),
            }));
        }
    } catch (error) { console.error("Failed to load projects:", error); }
    return [];
};

const saveProjectsToStorage = (projects: Project[]) => {
    try {
        localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch (error) { console.error("Failed to save projects:", error); }
};

const NewProjectModal: React.FC<{
  isOpen: boolean; onClose: () => void; onSave: (name: string, description: string) => void;
}> = ({ isOpen, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave(name.trim(), description.trim());
      setName(''); setDescription('');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="p-4 border-b flex justify-between items-center">
            <h3 className="text-base font-semibold text-gray-800">Create New Project</h3>
            <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100">
                <XIcon className="w-4 h-4 text-gray-500" />
            </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <div>
                <label htmlFor="projectName" className="block text-sm font-medium text-gray-700 mb-1">Project Name <span className="text-red-500">*</span></label>
                <input type="text" id="projectName" value={name} onChange={(e) => setName(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-1 focus:ring-purple-500 focus:border-purple-500" required autoFocus />
            </div>
            <div>
                <label htmlFor="projectDescription" className="block text-sm font-medium text-gray-700 mb-1">Project Description</label>
                <textarea id="projectDescription" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md shadow-sm resize-none focus:ring-1 focus:ring-purple-500 focus:border-purple-500" rows={3}/>
            </div>
          </div>
          <div className="p-4 bg-gray-50 border-t flex justify-end space-x-3">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-medium bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">Cancel</button>
            <button type="submit" className="px-4 py-2 text-sm font-medium bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:bg-gray-300 disabled:cursor-not-allowed" disabled={!name.trim()}>Start Project</button>
          </div>
        </form>
      </div>
    </div>
  );
};

const MainHeader: React.FC<{
    project: Project | null; onUpdateProjectName: (newName: string) => void; onDownloadZip: () => void;
    user: User; onConnectSupabase: () => void; onConnectGitHub: () => void; onNavigateToSubscriptions: () => void;
    onLogout: () => void; onOpenProjects: () => void; projectCount: number; onOpenSettings: () => void;
    onNavigateHome: () => void; onNewProject: () => void; onNavigateToAdmin: () => void;
}> = ({ 
    project, onUpdateProjectName, onDownloadZip, user, onConnectSupabase, onConnectGitHub, 
    onNavigateToSubscriptions, onLogout, onOpenProjects, projectCount, onOpenSettings,
    onNavigateHome, onNewProject, onNavigateToAdmin
}) => {
    const [isDeployMenuOpen, setIsDeployMenuOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const deployMenuRef = useRef<HTMLDivElement>(null);
    const userMenuRef = useRef<HTMLDivElement>(null);

    const [isEditingName, setIsEditingName] = useState(false);
    const [tempProjectName, setTempProjectName] = useState(project?.name || '');
    const nameInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => { setTempProjectName(project?.name || 'New Project'); }, [project]);
    useEffect(() => { if (isEditingName) { nameInputRef.current?.focus(); nameInputRef.current?.select(); } }, [isEditingName]);

    const handleNameUpdate = () => {
        if (project && tempProjectName.trim() && tempProjectName.trim() !== project.name) onUpdateProjectName(tempProjectName.trim());
        setIsEditingName(false);
    };
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (deployMenuRef.current && !deployMenuRef.current.contains(event.target as Node)) setIsDeployMenuOpen(false);
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setIsUserMenuOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleDeployClick = () => {
        if (!project) {
            alert("Please create or load a project to use deploy options.");
            return;
        }
        setIsDeployMenuOpen(p => !p);
    };
    
    const handleEditNameClick = () => {
        if (!project) {
            alert("Please create or load a project to edit its name.");
            return;
        }
        setIsEditingName(true);
    };

    const handleMenuAction = (action: () => void) => {
        action();
        setIsUserMenuOpen(false);
    };

    return (
        <header className="bg-white border-b border-gray-200 px-4 py-2 flex items-center justify-between flex-shrink-0 h-[57px]">
            <div className="flex items-center space-x-2">
                 {project && isEditingName ? (
                    <input ref={nameInputRef} type="text" value={tempProjectName} onChange={(e) => setTempProjectName(e.target.value)} onBlur={handleNameUpdate} onKeyDown={(e) => e.key === 'Enter' && handleNameUpdate()} className="text-sm font-semibold text-gray-800 bg-white border border-purple-400 rounded-md px-1"/>
                ) : ( <h1 className="text-sm font-semibold text-gray-800">{project?.name || 'No Project Selected'}</h1> )}
                <button onClick={handleEditNameClick} className="p-1 hover:bg-gray-100 rounded-full"><PencilIcon className="w-4 h-4 text-gray-500"/></button>
            </div>
            
            <div className="flex items-center space-x-3">
                 <div className="relative" ref={deployMenuRef}>
                    <button onClick={handleDeployClick} className="flex items-center space-x-2 px-3 py-1.5 bg-gray-800 hover:bg-gray-900 rounded-md text-sm font-medium text-white"><RocketIcon className="w-4 h-4" /><span>Deploy</span></button>
                     {isDeployMenuOpen && project && (
                        <div className="absolute right-0 mt-2 w-64 bg-white rounded-md shadow-lg z-20 border border-gray-100 py-1">
                            <div className="px-3 py-2 text-xs font-semibold text-gray-400">Integrations</div>
                            <div className="px-2">
                                <button onClick={() => { onConnectSupabase(); setIsDeployMenuOpen(false); }} disabled={!!project.supabase} className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md disabled:opacity-60"><span className="flex items-center"><SupabaseIcon className="w-4 h-4 mr-3" /> Supabase</span>{!!project.supabase && <CheckIcon className="w-4 h-4 text-green-500" />}</button>
                                <button onClick={() => { onConnectGitHub(); setIsDeployMenuOpen(false); }} disabled={!!project.github} className="w-full flex items-center justify-between px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md disabled:opacity-60"><span className="flex items-center"><GitHubIcon className="w-4 h-4 mr-3" /> GitHub</span>{!!project.github && <CheckIcon className="w-4 h-4 text-green-500" />}</button>
                            </div>
                            <div className="border-t border-gray-100 my-1"></div>
                            <div className="px-2"><button onClick={onDownloadZip} className="w-full flex items-center px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md"><ArrowDownTrayIcon className="w-4 h-4 mr-3" /><span>Download ZIP</span></button></div>
                        </div>
                    )}
                 </div>
                 <button onClick={onNavigateToSubscriptions} className="flex items-center space-x-2 px-3 py-1.5 bg-yellow-100 hover:bg-yellow-200 rounded-md text-sm font-medium text-yellow-800"><CoinsIcon className="w-4 h-4" /><span>{user.coins} Coins</span></button>
                 <button onClick={onOpenSettings} className="p-2 hover:bg-gray-100 rounded-md" title="API Key Settings">
                    <CogIcon className="w-5 h-5 text-gray-600" />
                 </button>
                 <div className="relative" ref={userMenuRef}>
                    <button onClick={() => setIsUserMenuOpen(p => !p)} className="p-2 hover:bg-gray-100 rounded-md"><MenuIcon className="w-5 h-5 text-gray-600"/></button>
                    {isUserMenuOpen && (
                         <div className="absolute right-0 mt-2 w-56 bg-white rounded-md shadow-lg z-20 border border-gray-100">
                             <div className="px-4 py-3 border-b">
                                 <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                                 <p className="text-xs text-gray-500 truncate">{user.email}</p>
                             </div>
                             <div className="py-1">
                                <a href="#" onClick={(e) => { e.preventDefault(); handleMenuAction(onNavigateHome); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                    <HomeIcon className="w-4 h-4 mr-3 text-gray-500" />Home Page
                                </a>
                                <a href="#" onClick={(e) => { e.preventDefault(); handleMenuAction(onNewProject); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                    <NewProjectIcon className="w-4 h-4 mr-3 text-gray-500" />New Project
                                </a>
                                <a href="#" onClick={(e) => { e.preventDefault(); handleMenuAction(onOpenProjects); }} className="flex items-center justify-between px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                    <div className="flex items-center"><FolderIcon className="w-4 h-4 mr-3 text-gray-500" />My Projects</div>
                                    <span className="bg-purple-100 text-purple-700 text-xs font-semibold px-2 py-0.5 rounded-full">{projectCount}</span>
                                </a>
                                <a href="#" onClick={(e) => { e.preventDefault(); handleMenuAction(onNavigateToAdmin); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                    <UserIcon className="w-4 h-4 mr-3 text-gray-500" />Admin Panel
                                </a>
                             </div>
                             <div className="py-1 border-t">
                                <a href="#" onClick={(e) => { e.preventDefault(); onLogout(); }} className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                                    <LogoutIcon className="w-4 h-4 mr-3 text-gray-500" />Logout
                                </a>
                             </div>
                         </div>
                    )}
                 </div>
            </div>
        </header>
    );
};

const Toolbar: React.FC<{
    activeTab: 'preview' | 'code'; setActiveTab: (tab: 'preview' | 'code') => void;
    device: 'desktop' | 'tablet' | 'mobile'; setDevice: (device: 'desktop' | 'tablet' | 'mobile') => void;
    onFullScreen: () => void; onRefresh: () => void;
    previewPath: string; onPreviewPathChange: (path: string) => void;
}> = ({ activeTab, setActiveTab, device, setDevice, onFullScreen, onRefresh, previewPath, onPreviewPathChange }) => {
    return (
        <div className="p-2 border-b border-gray-200 bg-white flex items-center justify-between h-[48px] flex-shrink-0 gap-2">
            <div className="flex items-center space-x-1 p-1 bg-gray-100 rounded-md">
                <button onClick={() => setActiveTab('preview')} className={`px-3 py-0.5 text-sm rounded flex items-center space-x-1.5 ${activeTab === 'preview' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:bg-white/60'}`}>
                    <div className={`w-1.5 h-1.5 rounded-full ${activeTab === 'preview' ? 'bg-blue-500' : 'bg-transparent'}`}></div><span>Preview</span>
                </button>
                <button onClick={() => setActiveTab('code')} className={`px-3 py-0.5 text-sm rounded flex items-center space-x-1.5 ${activeTab === 'code' ? 'bg-white shadow-sm text-gray-800' : 'text-gray-500 hover:bg-white/60'}`}>
                    <CodeBracketIcon className="w-4 h-4" /><span>Code</span>
                </button>
            </div>

            {activeTab === 'preview' && (
                <div className="flex-1 max-w-lg mx-2">
                    <div className="flex items-center bg-gray-100 rounded-md px-3 py-1.5 border border-transparent focus-within:bg-white focus-within:border-purple-400 focus-within:ring-2 focus-within:ring-purple-200 transition-all">
                        <span className="text-gray-400 text-xs mr-2 select-none">/</span>
                        <input 
                            type="text" 
                            value={previewPath} 
                            onChange={(e) => onPreviewPathChange(e.target.value)} 
                            className="bg-transparent border-none focus:ring-0 text-sm w-full text-gray-700 p-0"
                            placeholder="index.html"
                        />
                    </div>
                </div>
            )}
            
            <div className="flex items-center gap-2">
                {activeTab === 'preview' && (
                    <div className="flex items-center space-x-1 bg-gray-100 p-1 rounded-md">
                        <button onClick={() => setDevice('desktop')} className={`p-1.5 rounded-md transition-colors ${device === 'desktop' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`} title="Desktop"><ComputerDesktopIcon className="w-4 h-4"/></button>
                        <button onClick={() => setDevice('tablet')} className={`p-1.5 rounded-md transition-colors ${device === 'tablet' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`} title="Tablet"><DeviceTabletIcon className="w-4 h-4"/></button>
                        <button onClick={() => setDevice('mobile')} className={`p-1.5 rounded-md transition-colors ${device === 'mobile' ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:bg-gray-200'}`} title="Mobile"><DevicePhoneMobileIcon className="w-4 h-4"/></button>
                    </div>
                )}
                
                <div className="flex items-center space-x-1">
                    <button onClick={onRefresh} className="p-2 hover:bg-gray-100 rounded-md text-gray-600 transition-colors" title="Refresh Preview"><RefreshIcon className="w-4 h-4"/></button>
                    <button onClick={onFullScreen} className="p-2 hover:bg-gray-100 rounded-md text-gray-600 transition-colors" title="Full Screen"><ArrowsPointingOutIcon className="w-4 h-4"/></button>
                </div>
            </div>
        </div>
    );
}

export const WebsiteBuilder: React.FC<{
  user: User;
  setUser: (userOrFn: User | ((prevUser: User) => User)) => void;
  onNavigateHome: () => void;
  onNavigateToSubscriptions: () => void;
  onNavigateToAdmin: () => void;
  initialPrompt?: string | null;
  onPromptConsumed?: () => void;
}> = ({ user, setUser, onNavigateHome, onNavigateToSubscriptions, onNavigateToAdmin, initialPrompt, onPromptConsumed }) => {
    const [files, setFiles] = useState<FileNode[]>([]);
    const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
    const [generationState, setGenerationState] = useState<GenerationState>('idle');
    const [projects, setProjects] = useState<Project[]>(loadProjectsFromStorage);
    const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<'preview' | 'code'>('preview');
    const [device, setDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
    const [previewKey, setPreviewKey] = useState(0);
    const [activeProject, setActiveProject] = useState<Project | null>(null);
    const [isNewProjectModalOpen, setIsNewProjectModalOpen] = useState(false);
    const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
    const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);
    const [isGitHubModalOpen, setIsGitHubModalOpen] = useState(false);
    const [attachment, setAttachment] = useState<{ file: File; dataUrl: string } | null>(null);
    const [isCoinsModalOpen, setIsCoinsModalOpen] = useState(false);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    
    // Preview Navigation State
    const [previewPath, setPreviewPath] = useState('index.html');
    
    const [leftPanelWidthPercent, setLeftPanelWidthPercent] = useState(25);
    const resizerRef = useRef<HTMLDivElement>(null);
    const isCancelledRef = useRef(false);

    const [activeFilePath, setActiveFilePath] = useState<string | null>(null);
    const activeFile = useMemo(() => files.find(f => f.path === activeFilePath), [files, activeFilePath]);

    // Handle messages from iframe (navigation)
    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            if (event.data && event.data.type === 'NAVIGATE') {
                const requestedPath = event.data.path;
                const resolved = resolvePath(previewPath, requestedPath);
                setPreviewPath(resolved);
            }
        };
        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [previewPath]);

    const handleSelectFile = useCallback((path: string) => {
        setActiveFilePath(path);
        setActiveTab('code');
    }, []);

    const handleStopGeneration = useCallback(() => {
        isCancelledRef.current = true;
        setGenerationState('idle');
        const systemMessage: ChatMessage = { id: crypto.randomUUID(), role: 'model', content: "Generation stopped by user." };
        setMessages(prev => [...prev, systemMessage]);
    }, []);

    useEffect(() => {
        const resizer = resizerRef.current; if (!resizer) return;
        const handleMouseDown = (e: MouseEvent) => {
            e.preventDefault(); document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none';
            const handleMouseMove = (e: MouseEvent) => {
                const newWidthPercent = (e.clientX / window.innerWidth) * 100;
                if (newWidthPercent >= 20 && newWidthPercent <= 50) setLeftPanelWidthPercent(newWidthPercent);
            };
            const handleMouseUp = () => {
                document.body.style.cursor = 'default'; document.body.style.userSelect = 'auto';
                document.removeEventListener('mousemove', handleMouseMove); document.removeEventListener('mouseup', handleMouseUp);
            };
            document.addEventListener('mousemove', handleMouseMove); document.addEventListener('mouseup', handleMouseUp);
        };
        resizer.addEventListener('mousedown', handleMouseDown);
        return () => { if (resizer) resizer.removeEventListener('mousedown', handleMouseDown); };
    }, []);

    const handleLoadProject = useCallback((projectToLoad: Project) => {
        setActiveProject(projectToLoad);
        setFiles(projectToLoad.files);
        setMessages(projectToLoad.chatHistory.length > 0 ? projectToLoad.chatHistory : initialMessages);
        
        // Find main entry point
        const indexFile = projectToLoad.files.find(f => f.path === 'index.html') || projectToLoad.files.find(f => f.path.endsWith('index.html'));
        const initialPath = indexFile ? indexFile.path : (projectToLoad.files[0]?.path || 'index.html');
        setPreviewPath(initialPath);
        setActiveFilePath(initialPath);
    }, []);

    useEffect(() => {
        if (projects.length > 0 && !activeProject) {
            const lastProject = [...projects].sort((a, b) => b.savedAt.getTime() - a.savedAt.getTime())[0];
            if (lastProject) handleLoadProject(lastProject);
        }
    }, [projects, activeProject, handleLoadProject]);

    useEffect(() => { saveProjectsToStorage(projects); }, [projects]);

    const srcDoc = useMemo(() => {
        if (!activeProject || files.length === 0) return `<html><body style="display: flex; justify-content: center; align-items: center; height: 100%; font-family: sans-serif; color: #9ca3af; background-color: #f9fafb;"><div style="text-align: center;"><p>Your website preview will appear here.</p></div></body></html>`;
        return constructSrcDoc(files, previewPath);
    }, [files, activeProject, previewPath]);

    const handleDownloadZip = useCallback(async () => {
        if (!activeProject || files.length === 0) { alert("Please create or load a project first to download."); return; }
        const zip = new JSZip(); files.forEach(file => zip.file(file.path, file.content));
        const blob = await zip.generateAsync({ type: 'blob' });
        const link = document.createElement('a'); link.href = URL.createObjectURL(blob);
        link.download = `${activeProject.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.zip`;
        link.click(); URL.revokeObjectURL(link.href);
    }, [activeProject, files]);
    
    const updateProjectState = (updatedProject: Project) => {
        setActiveProject(updatedProject);
        setProjects(prev => prev.map(p => p.id === updatedProject.id ? updatedProject : p));
    };
    
    const runGeneration = useCallback(async (prompt: string, project: Project) => {
        isCancelledRef.current = false;
        const isFreePrompt = !project.freePromptUsed; const promptCost = 10;
        if (!isFreePrompt && user.coins < promptCost) { setIsCoinsModalOpen(true); return; }

        setGenerationState('generating');
        const userMessage: ChatMessage = { id: crypto.randomUUID(), role: 'user', content: prompt };
        setMessages(prev => [...prev, userMessage]);

        try {
            const aiResponse = await generateWebsite(prompt, project);
            if (isCancelledRef.current) { console.log("Generation cancelled."); return; }
            
            const modelMessage: ChatMessage = { id: crypto.randomUUID(), role: 'model', content: aiResponse.summary, aiSummary: aiResponse.aiSummary, editsMade: aiResponse.changedFileCount, generatedFiles: aiResponse.files.map(f => ({ path: f.path, action: 'UPDATE' })) };
            setMessages(prev => [...prev, modelMessage]);

            const updatedProject: Project = { 
                ...project, 
                files: aiResponse.files, 
                srcDoc: constructSrcDoc(aiResponse.files, 'index.html'), // Store default view
                savedAt: new Date(), 
                chatHistory: [...messages, userMessage, modelMessage], 
                freePromptUsed: true 
            };
            if (!isFreePrompt) setUser(prev => ({ ...prev, coins: prev.coins - promptCost }));
            
            updateProjectState(updatedProject);
            setFiles(aiResponse.files);
            setGenerationState('success');
            setPreviewKey(k => k + 1);
            
            // If new files created, check if we should switch preview path if current is invalid
            if (!aiResponse.files.find(f => f.path === previewPath)) {
                setPreviewPath('index.html');
            }
        } catch (error) {
            if (isCancelledRef.current) return;
            setGenerationState('error');
            const errorMessage: ChatMessage = { id: crypto.randomUUID(), role: 'model', content: `Error: ${error instanceof Error ? error.message : "Unknown error"}` };
            setMessages(prev => [...prev, errorMessage]);
        }
    }, [messages, user.coins, setUser, previewPath]);

    const handleSendMessage = useCallback((prompt: string) => {
        if (!activeProject) {
            setPendingPrompt(prompt); setIsNewProjectModalOpen(true); return;
        }
        runGeneration(prompt, activeProject); setAttachment(null);
    }, [activeProject, runGeneration]);

    useEffect(() => {
        if (initialPrompt && onPromptConsumed) { handleSendMessage(initialPrompt); onPromptConsumed(); }
    }, [initialPrompt, handleSendMessage, onPromptConsumed]);
    
    const handleSaveNewProject = (name: string, description: string) => {
        setIsNewProjectModalOpen(false);
        const newProject: Project = { id: crypto.randomUUID(), name, description, files: [], savedAt: new Date(), chatHistory: initialMessages, srcDoc: '', history: [], freePromptUsed: false };
        setProjects(prev => [...prev, newProject]); setActiveProject(newProject);
        setFiles([]); setMessages(initialMessages);
        if (pendingPrompt) { runGeneration(pendingPrompt, newProject); setPendingPrompt(null); setAttachment(null); }
    };

    const requireProject = (action: () => void, message?: string) => () => {
        if (!activeProject) alert(message || "Please create or load a project first."); else action();
    };

    return (
        <>
        <div className="h-screen w-screen flex bg-white font-sans text-gray-900 overflow-hidden">
            <LeftPanel 
                messages={messages} onSendMessage={handleSendMessage} generationState={generationState} 
                onStopGeneration={handleStopGeneration} onNavigateHome={onNavigateHome} 
                onOpenProjects={() => setIsProjectsModalOpen(true)} onNewProject={() => setIsNewProjectModalOpen(true)} 
                activeProject={activeProject} attachment={attachment} onSetAttachment={setAttachment}
                style={{ width: `${leftPanelWidthPercent}%` }}
                files={files} activeFile={activeFilePath} onSelectFile={handleSelectFile}
            />
             <div ref={resizerRef} className="w-1.5 flex-shrink-0 cursor-col-resize bg-gray-200 hover:bg-purple-300 transition-colors duration-200" />
            <main className="flex-1 flex flex-col min-w-0">
                <MainHeader 
                    project={activeProject} user={user} 
                    onUpdateProjectName={(name) => activeProject && updateProjectState({...activeProject, name})} 
                    onDownloadZip={handleDownloadZip} onConnectSupabase={requireProject(() => setIsSupabaseModalOpen(true))} 
                    onConnectGitHub={requireProject(() => setIsGitHubModalOpen(true))} 
                    onNavigateToSubscriptions={onNavigateToSubscriptions} onLogout={onNavigateHome}
                    onOpenProjects={() => setIsProjectsModalOpen(true)} projectCount={projects.length}
                    onOpenSettings={() => setIsSettingsModalOpen(true)}
                    onNavigateHome={onNavigateHome}
                    onNewProject={() => setIsNewProjectModalOpen(true)}
                    onNavigateToAdmin={onNavigateToAdmin}
                />
                <Toolbar 
                    activeTab={activeTab} setActiveTab={setActiveTab} device={device} setDevice={setDevice} 
                    onFullScreen={requireProject(() => window.open(URL.createObjectURL(new Blob([srcDoc], {type: 'text/html'}))))}
                    onRefresh={requireProject(() => setPreviewKey(k => k + 1))}
                    previewPath={previewPath}
                    onPreviewPathChange={setPreviewPath}
                />
                <div className="flex-1 flex flex-col min-h-0">
                    {activeProject ? (
                        <div className="flex-1 flex flex-col min-w-0">
                          <MainPanel srcDoc={srcDoc} isLoading={generationState === 'generating'} files={files} activeTab={activeTab} device={device} previewKey={previewKey} activeFile={activeFile} onFileContentChange={(path, content) => setFiles(fs => fs.map(f => f.path === path ? {...f, content} : f))} />
                        </div>
                    ) : ( 
                        <div className="flex-1 flex flex-col items-center justify-center bg-gray-50 p-8 text-center">
                            <div className="max-w-md">
                                <div className="mx-auto w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center"><NewProjectIcon className="w-6 h-6 text-gray-500" /></div>
                                <h2 className="mt-4 text-xl font-semibold text-gray-800">Welcome to Doveable AI</h2>
                                <p className="mt-2 text-sm text-gray-600">To get started, create a new project. You'll be able to describe your website and watch the AI build it file by file.</p>
                            </div>
                        </div> 
                    )}
                </div>
                
                 {/* Ad Slot for Builder Bottom - Horizontal Banner Friendly */}
                <div className="flex-shrink-0 border-t border-gray-200 bg-gray-50 min-h-[90px] flex items-center justify-center py-2 px-4">
                    <div className="w-full max-w-[728px]">
                        <AdDisplay location="preview-footer" />
                    </div>
                </div>

            </main>
        </div>
        <NewProjectModal isOpen={isNewProjectModalOpen} onClose={() => setIsNewProjectModalOpen(false)} onSave={handleSaveNewProject} />
        <MyProjectsModal isOpen={isProjectsModalOpen} onClose={() => setIsProjectsModalOpen(false)} projects={projects} onLoadProject={(p) => {handleLoadProject(p); setIsProjectsModalOpen(false);}} onUpdateProjectName={(id, name) => setProjects(projs => projs.map(p => p.id === id ? {...p, name} : p))} />
        <SupabaseModal isOpen={isSupabaseModalOpen} onClose={() => setIsSupabaseModalOpen(false)} onConnect={(d) => activeProject && updateProjectState({...activeProject, supabase: d})} />
        <GitHubModal isOpen={isGitHubModalOpen} onClose={() => setIsGitHubModalOpen(false)} onConnect={(d) => activeProject && updateProjectState({...activeProject, github: {repoUrl: "mock.url"}})} />
        <InsufficientCoinsModal isOpen={isCoinsModalOpen} onClose={() => setIsCoinsModalOpen(false)} onNavigateToSubscriptions={() => { setIsCoinsModalOpen(false); onNavigateToSubscriptions(); }} />
        <SettingsModal isOpen={isSettingsModalOpen} onClose={() => setIsSettingsModalOpen(false)} />
        </>
    );
};
