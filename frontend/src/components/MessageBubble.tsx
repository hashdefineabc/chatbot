import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChevronDown, ChevronRight, FileText } from 'lucide-react';
import { Message } from '../types';

interface Props {
  message: Message;
  streamingContent?: string;
}

export function MessageBubble({ message, streamingContent }: Props) {
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const isUser = message.role === 'user';
  const content = message.isStreaming ? streamingContent ?? '' : message.content;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-3xl w-full ${isUser ? 'ml-16' : 'mr-16'}`}>
        {/* Role label */}
        <p className={`text-xs mb-1 font-medium ${isUser ? 'text-right text-indigo-400' : 'text-gray-400'}`}>
          {isUser ? 'You' : 'Assistant'}
        </p>

        {/* Message bubble */}
        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? 'bg-indigo-600 text-white'
              : 'bg-gray-800 text-gray-100'
          }`}
        >
          {isUser ? (
            <p className="whitespace-pre-wrap">{content}</p>
          ) : (
            <div className="prose prose-invert prose-sm max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              {message.isStreaming && (
                <span className="inline-block w-2 h-4 bg-gray-300 animate-pulse ml-0.5" />
              )}
            </div>
          )}
        </div>

        {/* Source citations accordion */}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-2">
            <button
              onClick={() => setSourcesOpen(o => !o)}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-200 transition-colors"
            >
              {sourcesOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              {message.sources.length} source{message.sources.length > 1 ? 's' : ''} referenced
            </button>

            {sourcesOpen && (
              <div className="mt-2 space-y-2">
                {message.sources.map((src, i) => (
                  <div key={i} className="bg-gray-900 border border-gray-700 rounded-lg p-3 text-xs">
                    <div className="flex items-center gap-2 mb-1 text-gray-400">
                      <FileText size={12} />
                      <span className="font-medium">{src.documentName}</span>
                      {src.page && <span>· page {src.page}</span>}
                      {src.score && (
                        <span className="ml-auto text-gray-500">
                          {(src.score * 100).toFixed(0)}% match
                        </span>
                      )}
                    </div>
                    <p className="text-gray-300 line-clamp-3">{src.content}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
