import ReactMarkdown from 'react-markdown';
import { Message } from '@/types';

interface ChatMessageProps {
  message: Message;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';

  return (
    <article
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
      aria-label={`${isUser ? 'You' : 'AI'} said`}
    >
      <div
        className={`
          px-3 py-2 md:px-4 md:py-3 rounded-xl max-w-[85%] md:max-w-[75%]
          prose prose-sm md:prose-base prose-slate
          ${isUser ? 'bg-indigo-600 text-white prose-invert' : 'bg-slate-50 border border-slate-200'}
        `}
      >
        <ReactMarkdown>{message.content}</ReactMarkdown>
      </div>
    </article>
  );
}

export function LoadingMessage() {
  return (
    <article className="flex justify-start" aria-label="AI is typing">
      <div className="px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
        <div className="loading-dots flex gap-1" role="status" aria-label="Loading">
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </article>
  );
}
