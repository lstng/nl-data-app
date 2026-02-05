import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ChatMessage, LoadingMessage } from './ChatMessage';

describe('ChatMessage', () => {
  it('renders user message with correct styling', () => {
    render(
      <ChatMessage
        message={{
          id: 1,
          conversation_id: 'conv-1',
          role: 'user',
          content: 'Hello world',
        }}
      />
    );

    const article = screen.getByRole('article');
    expect(article).toHaveAttribute('aria-label', 'You said');
    expect(screen.getByText('Hello world')).toBeInTheDocument();
  });

  it('renders assistant message with correct styling', () => {
    render(
      <ChatMessage
        message={{
          id: 2,
          conversation_id: 'conv-1',
          role: 'assistant',
          content: 'Hi there!',
        }}
      />
    );

    const article = screen.getByRole('article');
    expect(article).toHaveAttribute('aria-label', 'AI said');
    expect(screen.getByText('Hi there!')).toBeInTheDocument();
  });

  it('renders markdown content', () => {
    render(
      <ChatMessage
        message={{
          id: 3,
          conversation_id: 'conv-1',
          role: 'assistant',
          content: '**Bold text** and *italic*',
        }}
      />
    );

    expect(screen.getByText('Bold text')).toBeInTheDocument();
    expect(screen.getByText('and')).toBeInTheDocument();
    expect(screen.getByText('italic')).toBeInTheDocument();
  });
});

describe('LoadingMessage', () => {
  it('renders loading indicator', () => {
    render(<LoadingMessage />);

    const article = screen.getByRole('article');
    expect(article).toHaveAttribute('aria-label', 'AI is typing');

    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-label', 'Loading');
  });

  it('renders three loading dots', () => {
    render(<LoadingMessage />);

    const dots = document.querySelectorAll('.loading-dots span');
    expect(dots).toHaveLength(3);
  });
});
