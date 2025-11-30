
import React from 'react';
import { FileNode } from '../types';

const CodeEditor: React.FC<{ file: FileNode | undefined, onContentChange: (newContent: string) => void }> = ({ file, onContentChange }) => {
    return (
        <div className="flex flex-col h-full bg-[#1e293b] text-white font-mono text-sm w-full">
            <div className="flex-shrink-0 p-2 bg-[#0f172a] text-xs text-gray-300 border-b border-gray-700">
                {file?.path || 'No file selected'}
            </div>
            <div className="flex-1 relative">
                 <textarea
                    value={file?.content || 'Select a file from the explorer to view its content.'}
                    onChange={(e) => onContentChange(e.target.value)}
                    className="w-full h-full bg-transparent resize-none p-4 leading-relaxed outline-none"
                    spellCheck="false"
                 />
            </div>
        </div>
    );
};

export const MainPanel: React.FC<{
  srcDoc: string;
  isLoading: boolean;
  files: FileNode[];
  activeTab: 'preview' | 'code';
  device: 'desktop' | 'tablet' | 'mobile';
  previewKey: number;
  activeFile: FileNode | undefined;
  onFileContentChange: (path: string, content: string) => void;
}> = ({ srcDoc, isLoading, files, activeTab, device, previewKey, activeFile, onFileContentChange }) => {
    const deviceWidths = {
        desktop: '100%',
        tablet: '768px',
        mobile: '375px',
    };
    const deviceHeights = {
        desktop: '100%',
        tablet: '1024px',
        mobile: '667px',
    }

    return (
        <div className="flex-1 bg-gray-100 flex items-center justify-center p-4 relative overflow-auto">
            {activeTab === 'preview' ? (
                <div 
                    className="bg-white shadow-lg rounded-lg transition-all duration-300 ease-in-out flex-shrink-0"
                    style={{ 
                        width: deviceWidths[device], 
                        height: device === 'desktop' ? '100%' : deviceHeights[device],
                        maxWidth: '100%',
                        maxHeight: '100%'
                    }}
                >
                    {isLoading && (
                        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
                           <div className="text-center p-4">
                               <div className="w-8 h-8 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4"></div>
                                <p className="font-semibold text-gray-700">Generating...</p>
                                <p className="text-sm text-gray-500">The AI is building your website.</p>
                           </div>
                        </div>
                    )}
                    <iframe
                        key={previewKey}
                        srcDoc={srcDoc}
                        title="Website Preview"
                        className="w-full h-full border-0 rounded-lg"
                        sandbox="allow-scripts allow-same-origin"
                    />
                </div>
            ) : (
                <CodeEditor 
                    file={activeFile} 
                    onContentChange={(newContent) => {
                        if (activeFile) {
                            onFileContentChange(activeFile.path, newContent);
                        }
                    }}
                />
            )}
        </div>
    );
};