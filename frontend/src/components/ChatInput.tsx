import React, { useState, useRef, KeyboardEvent } from 'react';
import { Send } from 'lucide-react';
import { useChat } from '../hooks/useChat';

export function ChatInput() {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { sendMessage, isStreaming } = useChat();

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    setText('');
    await sendMessage(trimmed);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-gray-700 p-4">
      <div className="flex items-end gap-3 bg-gray-800 rounded-2xl px-4 py-3">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isStreaming}
          placeholder="Ask a question about your documents… (Enter to send, Shift+Enter for new line)"
          rows={1}
          className="flex-1 bg-transparent text-gray-100 placeholder-gray-500 resize-none focus:outline-none text-sm leading-relaxed"
          style={{ maxHeight: '8rem' }}
        />
        <button
          onClick={handleSend}
          disabled={!text.trim() || isStreaming}
          className="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-700 disabled:cursor-not-allowed transition-colors"
        >
          <Send size={18} className="text-white" />
        </button>
      </div>
      <p className="text-xs text-gray-600 mt-1 text-center">
        Answers are grounded in your uploaded documents only.
      </p>
    </div>
  );
}
