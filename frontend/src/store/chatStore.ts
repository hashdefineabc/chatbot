import { create } from 'zustand';
import { Message, Session, UploadedDocument } from '../types';

interface ChatStore {
  // Auth
  userId: string | null;
  setUserId: (id: string | null) => void;

  // Sessions
  sessions: Session[];
  setSessions: (sessions: Session[]) => void;
  activeSessionId: string | null;
  setActiveSessionId: (id: string) => void;

  // Messages
  messages: Message[];
  setMessages: (messages: Message[]) => void;
  appendMessage: (message: Message) => void;
  isStreaming: boolean;
  setIsStreaming: (streaming: boolean) => void;

  // Streaming buffer — accumulates tokens for the current assistant reply
  streamingContent: string;
  appendStreamToken: (token: string) => void;
  finalizeStreamedMessage: (sources?: Message['sources']) => void;

  // Documents
  documents: UploadedDocument[];
  setDocuments: (docs: UploadedDocument[]) => void;
  addDocument: (doc: UploadedDocument) => void;
  updateDocumentStatus: (id: string, status: UploadedDocument['status']) => void;
}

export const useChatStore = create<ChatStore>((set, get) => ({
  userId: null,
  setUserId: id => set({ userId: id }),

  sessions: [],
  setSessions: sessions => set({ sessions }),
  activeSessionId: null,
  setActiveSessionId: id => set({ activeSessionId: id, messages: [], streamingContent: '' }),

  messages: [],
  setMessages: messages => set({ messages }),
  appendMessage: message => set(state => ({ messages: [...state.messages, message] })),
  isStreaming: false,
  setIsStreaming: streaming => set({ isStreaming: streaming }),

  streamingContent: '',
  appendStreamToken: token =>
    set(state => ({ streamingContent: state.streamingContent + token })),
  finalizeStreamedMessage: sources => {
    const { streamingContent, messages } = get();
    const assistantMessage: Message = {
      id: crypto.randomUUID(),
      role: 'assistant',
      content: streamingContent,
      timestamp: new Date(),
      sources,
    };
    set({ messages: [...messages, assistantMessage], streamingContent: '', isStreaming: false });
  },

  documents: [],
  setDocuments: docs => set({ documents: docs }),
  addDocument: doc => set(state => ({ documents: [...state.documents, doc] })),
  updateDocumentStatus: (id, status) =>
    set(state => ({
      documents: state.documents.map(d => (d.id === id ? { ...d, status } : d)),
    })),
}));
