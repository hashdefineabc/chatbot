import {
  collection,
  query,
  orderBy,
  where,
  onSnapshot,
  getDocs,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from './firebaseConfig';
import { Message, Session, UploadedDocument } from '../types';

export function subscribeToSessions(
  userId: string,
  callback: (sessions: Session[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'users', userId, 'sessions'),
    orderBy('updatedAt', 'desc')
  );

  return onSnapshot(q, snapshot => {
    const sessions: Session[] = snapshot.docs.map(doc => ({
      id: doc.id,
      title: doc.data().title || 'Untitled Chat',
      createdAt: new Date(doc.data().createdAt),
      updatedAt: new Date(doc.data().updatedAt),
      documentIds: doc.data().documentIds || [],
    }));
    callback(sessions);
  });
}

export function subscribeToDocuments(
  userId: string,
  callback: (docs: UploadedDocument[]) => void
): Unsubscribe {
  const q = query(
    collection(db, 'documents'),
    where('userId', '==', userId),
    orderBy('uploadedAt', 'desc')
  );

  return onSnapshot(q, snapshot => {
    const docs: UploadedDocument[] = snapshot.docs.map(doc => ({
      id: doc.id,
      fileName: doc.data().fileName,
      storageUrl: doc.data().storageUrl || '',
      chunkCount: doc.data().chunkCount || 0,
      status: doc.data().status as UploadedDocument['status'],
      uploadedAt: new Date(doc.data().uploadedAt),
    }));
    callback(docs);
  });
}

export async function loadMessages(
  userId: string,
  sessionId: string
): Promise<Message[]> {
  const q = query(
    collection(db, 'users', userId, 'sessions', sessionId, 'messages'),
    orderBy('timestamp', 'asc')
  );

  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => ({
    id: doc.id,
    role: doc.data().role as 'user' | 'assistant',
    content: doc.data().content,
    timestamp: new Date(doc.data().timestamp),
    sources: doc.data().sources || [],
  }));
}
