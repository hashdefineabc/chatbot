export interface SourceDocument {
  content: string;
  documentName: string;
  page?: number;
  score?: number;
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  sources?: SourceDocument[];
  isStreaming?: boolean;
}

export interface Session {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  documentIds?: string[];
}

export interface UploadedDocument {
  id: string;
  fileName: string;
  storageUrl: string;
  chunkCount: number;
  status: 'ingesting' | 'ready' | 'error';
  uploadedAt: Date;
}
