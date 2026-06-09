import React from 'react';
import { Toaster } from 'react-hot-toast';
import { useAuth } from './hooks/useAuth';
import { SessionSidebar } from './components/SessionSidebar';
import { ChatWindow } from './components/ChatWindow';
import { ChatInput } from './components/ChatInput';
import { LogIn, LogOut } from 'lucide-react';

export default function App() {
  const { userId, signIn, logOut } = useAuth();

  if (!userId) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-white mb-2">RAG Chatbot</h1>
          <p className="text-gray-400 mb-8">
            Upload documents and ask questions powered by Claude AI
          </p>
          <button
            onClick={signIn}
            className="flex items-center gap-2 mx-auto px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-medium transition-colors"
          >
            <LogIn size={18} />
            Sign in with Google
          </button>
        </div>
        <Toaster position="bottom-right" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-950 flex">
      <SessionSidebar />

      <main className="flex-1 flex flex-col">
        <header className="border-b border-gray-700 px-4 py-3 flex items-center justify-end">
          <button
            onClick={logOut}
            className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-200 transition-colors"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </header>

        <ChatWindow />
        <ChatInput />
      </main>

      <Toaster position="bottom-right" />
    </div>
  );
}
