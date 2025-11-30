
import React from 'react';
import { Project } from '../types';

export const MyProjectsModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    projects: Project[];
    onLoadProject: (project: Project) => void;
    onUpdateProjectName: (id: string, newName: string) => void;
}> = ({ isOpen, onClose, projects, onLoadProject, onUpdateProjectName }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
            <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] flex flex-col">
                <div className="p-4 border-b">
                    <h2 className="text-xl font-semibold">My Projects</h2>
                </div>
                <div className="flex-1 overflow-y-auto p-4">
                    <ul className="space-y-2">
                        {projects.sort((a,b) => b.savedAt.getTime() - a.savedAt.getTime()).map(p => (
                            <li key={p.id} className="p-3 bg-gray-50 rounded-md flex justify-between items-center">
                                <div>
                                    <p className="font-medium">{p.name}</p>
                                    <p className="text-xs text-gray-500">Last saved: {p.savedAt.toLocaleString()}</p>
                                </div>
                                <button onClick={() => onLoadProject(p)} className="px-3 py-1 text-sm bg-purple-600 text-white rounded-md">Load</button>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="p-4 bg-gray-50 border-t flex justify-end">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 rounded-md">Close</button>
                </div>
            </div>
        </div>
    );
};
