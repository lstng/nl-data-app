import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ExampleQueries } from './ExampleQueries';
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

describe('ExampleQueries', () => {
  beforeEach(() => {
    useChatStore.setState({
      conversations: [],
      currentConversationId: null,
      messages: [],
      sendState: { status: 'idle' },
      appError: null,
      apiKey: 'demo',
      sidebarOpen: true,
    });
  });

  it('renders heading and description', () => {
    render(<ExampleQueries />);

    expect(screen.getByText(/ask questions about your data/i)).toBeInTheDocument();
    expect(screen.getByText(/query business partner data/i)).toBeInTheDocument();
  });

  it('renders demo query buttons in demo mode', () => {
    render(<ExampleQueries />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(5);

    expect(screen.getByText(/how many partners are there/i)).toBeInTheDocument();
    expect(screen.getByText(/which cities have the most/i)).toBeInTheDocument();
    expect(screen.getByText(/gender breakdown/i)).toBeInTheDocument();
  });

  it('renders OpenAI query buttons when using API key', () => {
    useChatStore.setState({ apiKey: 'sk-test' });
    render(<ExampleQueries />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(6);

    expect(screen.getByText(/how many business partners/i)).toBeInTheDocument();
    expect(screen.getByText(/age distribution/i)).toBeInTheDocument();
  });

  it('triggers sendMessage when example query is clicked', async () => {
    render(<ExampleQueries />);

    const button = screen.getByText(/how many partners/i);
    fireEvent.click(button);

    // Verify store transitions to sending state
    await waitFor(() => {
      expect(useChatStore.getState().sendState.status).toBe('sending');
    });

    // Wait for async operation to complete
    await waitFor(() => {
      expect(useChatStore.getState().sendState.status).toBe('idle');
    });
  });
});
