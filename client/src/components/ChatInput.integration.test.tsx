import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ChatInput } from './ChatInput';
import { useChatStore } from '@/store/chatStore';

vi.mock('@/api', () => ({
  createConversation: vi
    .fn()
    .mockResolvedValue({ id: 'conv-1', created_at: '', updated_at: '', preview: null }),
  sendMessage: vi.fn().mockResolvedValue({
    userMessage: { id: 1, conversation_id: 'conv-1', role: 'user', content: 'test' },
    assistantMessage: { id: 2, conversation_id: 'conv-1', role: 'assistant', content: 'response' },
  }),
  getConversations: vi.fn().mockResolvedValue([]),
}));

describe('ChatInput', () => {
  beforeEach(() => {
    useChatStore.setState({
      conversations: [],
      currentConversationId: null,
      messages: [],
      sendState: { status: 'idle' },
      appError: null,
      apiKey: '',
      sidebarOpen: true,
    });
  });

  it('renders textarea and send button', () => {
    render(<ChatInput />);

    expect(screen.getByPlaceholderText(/ask a question/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument();
  });

  it('updates input value on change', () => {
    render(<ChatInput />);

    const textarea = screen.getByPlaceholderText(/ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Hello' } });

    expect(textarea).toHaveValue('Hello');
  });

  it('clears input after submit', async () => {
    useChatStore.setState({ apiKey: 'demo', currentConversationId: 'conv-1' });
    render(<ChatInput />);

    const textarea = screen.getByPlaceholderText(/ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Test message' } });
    fireEvent.submit(textarea.closest('form')!);

    expect(textarea).toHaveValue('');

    await waitFor(() => {
      expect(useChatStore.getState().sendState.status).toBe('idle');
    });
  });

  it('sets error state if no API key', async () => {
    render(<ChatInput />);

    const textarea = screen.getByPlaceholderText(/ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Test message' } });
    fireEvent.submit(textarea.closest('form')!);

    await waitFor(() => {
      expect(useChatStore.getState().sendState.status).toBe('error');
    });
  });

  it('sends on Enter key', async () => {
    useChatStore.setState({ apiKey: 'demo', currentConversationId: 'conv-1' });
    render(<ChatInput />);

    const textarea = screen.getByPlaceholderText(/ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Enter test' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    expect(textarea).toHaveValue('');

    await waitFor(() => {
      expect(useChatStore.getState().sendState.status).toBe('idle');
    });
  });

  it('does not send on Shift+Enter', () => {
    useChatStore.setState({ apiKey: 'demo' });
    render(<ChatInput />);

    const textarea = screen.getByPlaceholderText(/ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Multiline' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });

    expect(textarea).toHaveValue('Multiline');
  });

  it('disables button when sending', () => {
    useChatStore.setState({ sendState: { status: 'sending' } });
    render(<ChatInput />);

    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled();
  });

  it('disables button when input is empty', () => {
    render(<ChatInput />);

    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled();
  });

  it('enables button when input has text', () => {
    render(<ChatInput />);

    const textarea = screen.getByPlaceholderText(/ask a question/i);
    fireEvent.change(textarea, { target: { value: 'Some text' } });

    expect(screen.getByRole('button', { name: /send/i })).toBeEnabled();
  });
});
