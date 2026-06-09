import { useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import { uploadPdf } from '../firebase/storageService';
import { subscribeToDocuments } from '../firebase/firestoreService';
import { useChatStore } from '../store/chatStore';
import { useAuth } from './useAuth';
import { UploadedDocument } from '../types';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8080';

export function useDocuments() {
  const { addDocument, updateDocumentStatus, documents, setDocuments, userId } = useChatStore();
  const { getIdToken } = useAuth();

  // Load all previously uploaded documents from Firestore on mount
  useEffect(() => {
    if (!userId) return;
    const unsubscribe = subscribeToDocuments(userId, setDocuments);
    return unsubscribe;
  }, [userId, setDocuments]);

  const uploadDocument = useCallback(
    async (file: File) => {
      const documentId = crypto.randomUUID();

      const placeholder: UploadedDocument = {
        id: documentId,
        fileName: file.name,
        storageUrl: '',
        chunkCount: 0,
        status: 'ingesting',
        uploadedAt: new Date(),
      };
      addDocument(placeholder);

      const toastId = toast.loading(`Uploading ${file.name}…`);

      try {
        const storageUrl = await uploadPdf(file, documentId, progress => {
          toast.loading(`Uploading ${file.name}… ${progress}%`, { id: toastId });
        });

        toast.loading(`Processing ${file.name}…`, { id: toastId });

        const token = await getIdToken();
        const response = await fetch(`${BACKEND_URL}/api/documents/ingest`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            storageUrl,
            documentName: file.name,
            userId: 'authenticated',
          }),
        });

        if (!response.ok) {
          throw new Error(`Ingestion failed: ${response.status}`);
        }

        const { chunkCount } = await response.json();
        updateDocumentStatus(documentId, 'ready');
        toast.success(`${file.name} ready — ${chunkCount} chunks indexed`, { id: toastId });
      } catch (error) {
        console.error('Upload error:', error);
        updateDocumentStatus(documentId, 'error');
        toast.error(`Failed to process ${file.name}`, { id: toastId });
      }
    },
    [addDocument, updateDocumentStatus, getIdToken]
  );

  return { documents, uploadDocument };
}
