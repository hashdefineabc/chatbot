import React, { useEffect } from 'react';
import { MessageSquare, Plus } from 'lucide-react';
import { useChatStore } from '../store/chatStore';
import { subscribeToSessions, loadMessages } from '../firebase/firestoreService';
import { DocumentUpload } from './DocumentUpload';

export function SessionSidebar() {
  const {
    userId,
    sessions,
    setSessions,
    activeSessionId,
    setActiveSessionId,
    setMessages,
  } = useChatStore();

  // Subscribe to Firestore sessions in real time
  useEffect(() => {
    if (!userId) return;
    const unsubscribe = subscribeToSessions(userId, setSessions);
    return unsubscribe;
  }, [userId, setSessions]);

  const handleSessionClick = async (sessionId: string) => {
    if (!userId) return;
    setActiveSessionId(sessionId);
    const messages = await loadMessages(userId, sessionId);
    setMessages(messages);
  };

  const handleNewChat = () => {
    const newId = crypto.randomUUID();
    setActiveSessionId(newId);
    setMessages([]);
  };

  return (
    <aside className="w-64 bg-gray-900 border-r border-gray-700 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <h1 className="text-sm font-semibold text-gray-100">RAG Chatbot</h1>
        <button
          onClick={handleNewChat}
          className="p-1.5 rounded-lg hover:bg-gray-700 transition-colors"
          title="New chat"
        >
          <Plus size={16} className="text-gray-400" />
        </button>
      </div>

      {/* Document upload */}
      <DocumentUpload />

      {/* Session list */}
      <nav className="flex-1 overflow-y-auto p-2">
        <p className="text-xs text-gray-500 uppercase tracking-wider px-2 mb-2">Chat History</p>
        {sessions.length === 0 && (
          <p className="text-xs text-gray-600 px-2">No conversations yet</p>
        )}
        {sessions.map(session => (
          <button
            key={session.id}
            onClick={() => handleSessionClick(session.id)}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm mb-1 flex items-center gap-2 transition-colors ${
              activeSessionId === session.id
                ? 'bg-indigo-700 text-white'
                : 'text-gray-300 hover:bg-gray-800'
            }`}
          >
            <MessageSquare size={14} className="shrink-0" />
            <span className="truncate">{session.title}</span>
          </button>
        ))}
      </nav>
    </aside>
  );
}
