import { useCallback } from 'react';
import toast from 'react-hot-toast';
import { useChatStore } from '../store/chatStore';
import { useAuth } from './useAuth';
import { SourceDocument } from '../types';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8080';

export function useChat() {
  const {
    activeSessionId,
    setActiveSessionId,
    appendMessage,
    isStreaming,
    setIsStreaming,
    appendStreamToken,
    finalizeStreamedMessage,
    streamingContent,
    userId,
  } = useChatStore();

  const { getIdToken } = useAuth();

  const sendMessage = useCallback(
    async (text: string) => {
      if (!text.trim() || isStreaming || !userId) return;

      // Ensure a session exists
      const sessionId = activeSessionId ?? crypto.randomUUID();
      if (!activeSessionId) setActiveSessionId(sessionId);

      // Optimistically add the user message to the UI
      appendMessage({
        id: crypto.randomUUID(),
        role: 'user',
        content: text,
        timestamp: new Date(),
      });

      setIsStreaming(true);

      try {
        const token = await getIdToken();

        const response = await fetch(`${BACKEND_URL}/api/chat/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ message: text, sessionId, userId }),
        });

        if (!response.ok) {
          throw new Error(`Server error: ${response.status}`);
        }

        const reader = response.body!.getReader();
        const decoder = new TextDecoder();
        let sources: SourceDocument[] | undefined;

        // Parse SSE stream: "data: <payload>\n\n" format
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('event: sources')) {
              // next data line will be the sources JSON — handled below
              continue;
            }
            if (line.startsWith('event: done')) continue;
            if (line.startsWith('data: ')) {
              const payload = line.slice(6);
              if (payload === '[DONE]') continue;
              try {
                // Try to parse as sources JSON (sent after "event: sources")
                const parsed = JSON.parse(payload);
                if (Array.isArray(parsed)) {
                  sources = parsed as SourceDocument[];
                  continue;
                }
              } catch {
                // Not JSON — it's a regular token
              }
              appendStreamToken(payload);
            }
          }
        }

        finalizeStreamedMessage(sources);
      } catch (error) {
        console.error('Chat error:', error);
        toast.error('Failed to get a response. Please try again.');
        setIsStreaming(false);
      }
    },
    [activeSessionId, isStreaming, userId, getIdToken, appendMessage, setIsStreaming,
     appendStreamToken, finalizeStreamedMessage, setActiveSessionId]
  );

  return { sendMessage, isStreaming, streamingContent };
}
