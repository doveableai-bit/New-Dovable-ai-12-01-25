
import React, { useState, useRef, useEffect, Fragment } from 'react';
import { ChatMessage, GenerationState, Project, FileNode } from '../types';
import { 
    PaperClipIcon, ArrowUpIcon, HomeIcon, FolderIcon, NewProjectIcon, 
    ChevronDownIcon, ChevronUpIcon, XIcon, StopIcon, ChatBubbleLeftRightIcon,
    DocumentIcon
} from './icons/Icons';
import { AdDisplay } from './AdDisplay';

const SidebarHeader: React.FC = () => {
    return (
        <div className="p-4 border-b border-gray-200">
            <div className="flex items-center space-x-3 min-w-0">
                <div className="w-8 h-8 bg-purple-600 text-white rounded-md flex items-center justify-center font-bold text-xl flex-shrink-0">D</div>
                <span className="text-lg font-semibold text-gray-800 truncate">Doveable AI</span>
            </div>
        </div>
    );
};


export default function LeftPanel({
  messages,
  onSendMessage,
  generationState,
  onStopGeneration,
  activeProject,
  attachment,
  onSetAttachment,
  style,
  files,
  activeFile,
  onSelectFile,
}: {
  messages: ChatMessage[];
  onSendMessage: (prompt: string) => void;
  generationState: GenerationState;
  onStopGeneration: () => void;
  onNavigateHome: () => void;
  onOpenProjects: () => void;
  onNewProject: () => void;
  activeProject: Project | null;
  attachment: { file: File; dataUrl: string } | null;
  onSetAttachment: (attachment: { file: File; dataUrl: string } | null) => void;
  style: React.CSSProperties;
  files: FileNode[];
  activeFile: string | null;
  onSelectFile: (path: string) => void;
}) {
    const [input, setInput] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [activeView, setActiveView] = useState<'chat' | 'files'>('chat');

    const handleSend = () => {
        if (input.trim() || attachment) {
            onSendMessage(input.trim());
            setInput('');
        }
    };
    
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                onSetAttachment({ file, dataUrl: e.target?.result as string });
            };
            reader.readAsDataURL(file);
        }
    };

    return (
        <aside 
            className="flex-shrink-0 bg-gray-50 border-r border-gray-200 flex flex-col h-screen"
            style={style}
        >
            <SidebarHeader />
            
            <div className="p-2 border-b border-gray-200 flex-shrink-0">
                <div className="flex bg-gray-200 rounded-md p-1 space-x-1">
                    <button onClick={() => setActiveView('chat')} className={`w-full flex items-center justify-center space-x-2 py-1 text-sm font-semibold rounded-md transition-all ${activeView === 'chat' ? 'bg-white shadow-sm text-purple-700' : 'text-gray-600 hover:bg-white/50'}`}>
                        <ChatBubbleLeftRightIcon className="w-4 h-4" /><span>Chat</span>
                    </button>
                    <button onClick={() => setActiveView('files')} className={`w-full flex items-center justify-center space-x-2 py-1 text-sm font-semibold rounded-md transition-all ${activeView === 'files' ? 'bg-white shadow-sm text-purple-700' : 'text-gray-600 hover:bg-white/50'}`}>
                        <FolderIcon className="w-4 h-4" /><span>Files</span>
                    </button>
                </div>
            </div>

            {activeView === 'chat' && (
                <div className="flex-1 overflow-y-auto p-4 space-y-6 min-h-0">
                    {messages.map(msg => (
                        <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                           <div className={`p-3 rounded-lg max-w-sm text-sm ${msg.role === 'user' ? 'bg-purple-600 text-white' : 'bg-white text-gray-800 border border-gray-200'}`}>
                               {msg.content.split('\n').map((line, i) => <Fragment key={i}>{line}<br/></Fragment>)}
                               {msg.role === 'model' && msg.generatedFiles && msg.generatedFiles.length > 0 && (
                                <div className="mt-2 pt-2 border-t border-gray-300">
                                    <p className="text-xs text-gray-600 font-semibold mb-1">File Changes:</p>
                                    <ul className="space-y-1">
                                        {msg.generatedFiles.map(file => (
                                            <li key={file.path}>
                                                <button onClick={() => onSelectFile(file.path)} className="text-xs text-purple-600 hover:underline">
                                                    {file.path}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                               )}
                           </div>
                        </div>
                    ))}
                    {generationState === 'generating' && (
                        <div className="flex items-start">
                            <div className="p-3 rounded-lg bg-white border border-gray-200">
                                <div className="flex items-center space-x-2">
                                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></div>
                                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                                    <div className="w-2 h-2 bg-purple-500 rounded-full animate-pulse" style={{animationDelay: '0.4s'}}></div>
                                </div>
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>
            )}
            
            {activeView === 'files' && (
                 <div className="flex-1 overflow-y-auto p-2 min-h-0">
                    <ul className="space-y-0.5">
                        {files.map(file => (
                            <li key={file.path}>
                                <button
                                onClick={() => onSelectFile(file.path)}
                                className={`w-full flex items-center text-left px-2 py-1.5 text-sm rounded-md truncate transition-colors ${activeFile === file.path ? 'bg-purple-100 text-purple-800 font-medium' : 'text-gray-600 hover:bg-gray-100'}`}
                                >
                                <DocumentIcon className="w-4 h-4 mr-2 flex-shrink-0" />
                                <span>{file.path}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            <div className="p-4 border-t border-gray-200 bg-gray-50 flex-shrink-0">
                 {/* Ad Slot for Sidebar */}
                <AdDisplay location="sidebar-bottom" />
                
                {attachment && (
                    <div className="mb-2 p-2 bg-purple-50 rounded-md flex items-center justify-between text-sm">
                        <span className="truncate">{attachment.file.name}</span>
                        <button onClick={() => onSetAttachment(null)}><XIcon className="w-4 h-4 text-purple-600"/></button>
                    </div>
                )}
                <div className="bg-white border border-gray-200 rounded-lg">
                    <textarea
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}}
                        placeholder="Describe the changes you want to make..."
                        className="w-full p-3 bg-transparent rounded-t-lg resize-none focus:ring-0 focus:outline-none text-sm border-0"
                        rows={3}
                        disabled={generationState === 'generating'}
                    />
                    <div className="flex items-center justify-between p-2 border-t border-gray-200">
                        <div className="flex items-center">
                             <button onClick={() => fileInputRef.current?.click()} className="p-2 text-gray-500 hover:bg-gray-100 rounded-md" title="Attach file">
                                <PaperClipIcon className="w-5 h-5" />
                                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" />
                             </button>
                        </div>
                         <p className="text-xs text-purple-600 font-medium">
                            {activeProject && !activeProject.freePromptUsed ? "First prompt is free" : ``}
                        </p>
                        {generationState === 'generating' ? (
                            <button
                                onClick={onStopGeneration}
                                className="w-8 h-8 flex items-center justify-center bg-black text-white rounded-md hover:bg-gray-800 transition-all duration-200 ease-in-out transform hover:scale-105 active:scale-95"
                                title="Stop Generation"
                            >
                                <StopIcon className="w-4 h-4" />
                            </button>
                        ) : (
                            <button
                                onClick={handleSend}
                                disabled={!input.trim() && !attachment}
                                className="w-8 h-8 flex items-center justify-center bg-black text-white rounded-md hover:bg-gray-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-all duration-200 ease-in-out transform hover:scale-105 active:scale-95 disabled:hover:scale-100"
                                title="Send message"
                            >
                                <ArrowUpIcon className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </aside>
    );
}
