import { useState, KeyboardEvent } from 'react';
import { useChatStore } from '@/store/chatStore';
import { Button } from '@/components/ui';

export function ChatInput() {
  const [input, setInput] = useState('');
  const sendState = useChatStore((s) => s.sendState);
  const sendMessage = useChatStore((s) => s.sendMessage);

  const isLoading = sendState.status === 'sending';

  const handleSend = () => {
    const text = input.trim();
    if (!text) {
      return;
    }
    void sendMessage(text);
    setInput('');
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="shrink-0 p-4 md:p-6 border-t border-gray-200 bg-gray-50">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex gap-2 md:gap-3 max-w-4xl mx-auto"
      >
        <label htmlFor="message-input" className="sr-only">
          Message input
        </label>
        <textarea
          id="message-input"
          className="flex-1 px-3 py-2 md:px-4 md:py-3 text-sm md:text-base
                     border border-gray-300 rounded-xl resize-none
                     focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent
                     min-h-[44px] max-h-48"
          placeholder="Ask a question about the business partner data..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          aria-describedby="input-hint"
        />
        <span id="input-hint" className="sr-only">
          Press Enter to send, Shift+Enter for new line
        </span>
        <Button type="submit" disabled={isLoading || !input.trim()} aria-label="Send message">
          <span className="hidden md:inline">Send</span>
          <span className="md:hidden">→</span>
        </Button>
      </form>
    </div>
  );
}
