import { useRef, useEffect } from 'react';
import { useChatStore } from '@/store/chatStore';
import { ChatMessage, LoadingMessage } from '@/components/ChatMessage';
import { ExampleQueries } from '@/components/ExampleQueries';
import { ChatInput } from '@/components/ChatInput';
import { MobileSidebarToggle } from '@/components/Sidebar';
import { PencilIcon, IconButton } from '@/components/ui';

export function ChatArea() {
  const messages = useChatStore((s) => s.messages);
  const sendState = useChatStore((s) => s.sendState);
  const appError = useChatStore((s) => s.appError);
  const newChat = useChatStore((s) => s.newChat);
  const apiKey = useChatStore((s) => s.apiKey);
  const isDemoMode = apiKey === 'demo';
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const hasUserInteracted = useRef(false);
  const isLoading = sendState.status === 'sending';

  useEffect(() => {
    if (isLoading) {
      hasUserInteracted.current = true;
    }
  }, [isLoading]);

  useEffect(() => {
    // Only scroll after user has sent at least one message this session
    if (hasUserInteracted.current && messages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const error = sendState.status === 'error' ? sendState.error : appError?.message;
  const isOnLandingPage = messages.length === 0;

  return (
    <div className="h-full flex flex-col bg-white" role="main">
      <header className="shrink-0 px-4 py-3 border-b border-gray-200 bg-gray-50 flex items-center gap-2">
        {/* Mobile only - sidebar toggle and new chat */}
        <MobileSidebarToggle />
        <IconButton
          onClick={() => newChat()}
          aria-label="New chat"
          disabled={isOnLandingPage}
          className="md:hidden disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <PencilIcon />
        </IconButton>
        <div className="h-6 w-px bg-gray-300 mx-1 md:hidden" aria-hidden="true" />
        <h2 className="text-sm md:text-base font-medium text-gray-600">
          Query business partner data using natural language
        </h2>
      </header>

      {isDemoMode && (
        <div className="shrink-0 px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-700 text-xs text-center">
          Demo mode: limited to predefined queries. Use an OpenAI API key for full conversational
          AI.
        </div>
      )}

      <div
        className="flex-1 overflow-y-auto p-4 md:p-6 min-h-0"
        role="log"
        aria-live="polite"
        aria-label="Chat messages"
      >
        {messages.length === 0 ? (
          <ExampleQueries />
        ) : (
          <div className="max-w-4xl mx-auto space-y-4">
            {messages.map((msg, idx) => {
              return <ChatMessage key={msg.id ?? idx} message={msg} />;
            })}
            {isLoading && <LoadingMessage />}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div
          role="alert"
          className="shrink-0 mx-4 md:mx-6 mb-2 px-4 py-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm"
        >
          {error}
        </div>
      )}

      <ChatInput />
    </div>
  );
}
