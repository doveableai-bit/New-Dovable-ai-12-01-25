
import React, { useState } from 'react';
import { AdDisplay } from '../components/AdDisplay';

const ArrowUpIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
    </svg>
);

const CommunityCard = ({ title, author, color, icon }: { title: string, author: string, color: string, icon: 'shop' | 'photo' }) => {
    const icons = {
        shop: (
            <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-black/50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
        ),
        photo: (
             <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
        )
    };

    return (
        <div className="w-full">
            <div className={`aspect-[4/3] rounded-xl flex items-center justify-center ${color}`}>
                {icons[icon]}
            </div>
            <div className="flex items-center mt-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white mr-3 ${author.startsWith("A") ? 'bg-pink-400' : 'bg-blue-400'}`}>
                    {author.charAt(0)}
                </div>
                <div>
                    <p className="font-semibold text-gray-800">{title}</p>
                    <p className="text-sm text-gray-500">by {author}</p>
                </div>
            </div>
        </div>
    );
};


export default function HomePage({ onStartBuilding, onNavigateToAdmin }: { onStartBuilding: (prompt?: string) => void, onNavigateToAdmin: () => void }) {
    const [prompt, setPrompt] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (prompt.trim()) {
            onStartBuilding(prompt.trim());
        }
    };
    
    return (
        <div className="bg-white min-h-screen font-sans text-gray-900 flex flex-col">
            <header className="fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-sm z-10">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between items-center h-16">
                        <div className="flex items-center space-x-2">
                            <div className="w-8 h-8 bg-gray-900 text-white rounded-md flex items-center justify-center font-bold text-xl">D</div>
                            <span className="font-bold text-xl text-gray-900">Doveable AI</span>
                        </div>
                        <div className="flex items-center space-x-4">
                            <a href="#" className="text-sm font-medium hover:text-gray-600">Log in</a>
                            <button onClick={() => onStartBuilding()} className="px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-md hover:bg-gray-700">Get started</button>
                        </div>
                    </div>
                </div>
            </header>

            <main className="pt-20 pb-12 flex-grow">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
                    <div className="inline-block px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full mb-4">
                        Introducing Doveable x Shopify
                    </div>
                    <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight">
                        Build something<br/>
                        <span className="text-purple-600">Doveable</span>
                    </h1>
                    <p className="mt-4 max-w-2xl mx-auto text-lg text-gray-600">
                        Create apps and websites by chatting with AI
                    </p>

                    <div className="mt-6 max-w-xl mx-auto">
                        <form onSubmit={handleSubmit} className="relative">
                            <input
                                type="text"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="Describe your project... let's build something Doveable!"
                                className="w-full pl-12 pr-4 py-3 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                            <button type="submit" className="absolute left-4 top-1/2 -translate-y-1/2 p-1.5 bg-gray-900 text-white rounded-md hover:bg-gray-700 transition-colors" aria-label="Start building">
                               <ArrowUpIcon/>
                            </button>
                        </form>
                    </div>
                </div>

                <div className="container mx-auto px-4 sm:px-6 lg:px-8 mt-16">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold">From the Community</h2>
                        <a href="#" className="text-sm font-medium text-purple-600 hover:underline">View all →</a>
                    </div>
                    <div className="flex space-x-2 mb-6 border-b">
                        <button className="px-3 py-2 text-sm font-semibold border-b-2 border-gray-900 text-gray-900">Featured</button>
                        <button className="px-3 py-2 text-sm font-semibold text-gray-500 hover:text-gray-800">Discover</button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                        <CommunityCard title="GreenLeaf Planters" author="Anna Wong" color="bg-green-200" icon="shop" />
                        <CommunityCard title="Leno & Light" author="Mark Chen" color="bg-gray-800" icon="photo" />
                    </div>
                    
                    <div className="mt-12">
                        <AdDisplay location="home-feed" />
                    </div>
                </div>
            </main>
            
            <footer className="border-t">
                <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 text-sm text-gray-500">
                    <div className="flex justify-between items-center">
                        <p>© 2025 Doveable AI. All rights reserved.</p>
                        <div className="flex space-x-4">
                            <a href="#" onClick={(e) => { e.preventDefault(); onNavigateToAdmin(); }} className="hover:text-gray-800">Admin Login</a>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
}
