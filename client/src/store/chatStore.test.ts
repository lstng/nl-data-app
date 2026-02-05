import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useChatStore } from '@/store/chatStore';

// Mock the API module
vi.mock('@/api', () => ({
  getConversations: vi.fn(),
  createConversation: vi.fn(),
  getConversation: vi.fn(),
  deleteConversation: vi.fn(),
  sendMessage: vi.fn(),
}));

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(window, 'localStorage', { value: localStorageMock });

// Import mocked API functions
import * as api from '@/api';

describe('chatStore', () => {
  beforeEach(() => {
    // Reset store state
    useChatStore.setState({
      conversations: [],
      currentConversationId: null,
      messages: [],
      sendState: { status: 'idle' },
      appError: null,
      apiKey: '',
      sidebarOpen: true,
    });
    localStorageMock.clear();
    vi.clearAllMocks();
  });

  describe('setApiKey', () => {
    it('updates apiKey state and localStorage', () => {
      const { setApiKey } = useChatStore.getState();

      setApiKey('sk-test-key');

      expect(useChatStore.getState().apiKey).toBe('sk-test-key');
      expect(localStorageMock.getItem('llm_api_key')).toBe('sk-test-key');
    });
  });

  describe('toggleSidebar', () => {
    it('toggles sidebar state', () => {
      const { toggleSidebar } = useChatStore.getState();

      expect(useChatStore.getState().sidebarOpen).toBe(true);

      toggleSidebar();
      expect(useChatStore.getState().sidebarOpen).toBe(false);

      toggleSidebar();
      expect(useChatStore.getState().sidebarOpen).toBe(true);
    });
  });

  describe('closeSidebar', () => {
    it('closes sidebar', () => {
      const { closeSidebar } = useChatStore.getState();

      expect(useChatStore.getState().sidebarOpen).toBe(true);

      closeSidebar();
      expect(useChatStore.getState().sidebarOpen).toBe(false);
    });
  });

  describe('clearError', () => {
    it('clears appError', () => {
      useChatStore.setState({ appError: { message: 'Test error', timestamp: Date.now() } });

      const { clearError } = useChatStore.getState();
      clearError();

      expect(useChatStore.getState().appError).toBeNull();
    });

    it('resets sendState to idle if it was error', () => {
      useChatStore.setState({ sendState: { status: 'error', error: 'Send failed' } });

      const { clearError } = useChatStore.getState();
      clearError();

      expect(useChatStore.getState().sendState).toEqual({ status: 'idle' });
    });

    it('keeps sendState if it was not error', () => {
      useChatStore.setState({ sendState: { status: 'sending' } });

      const { clearError } = useChatStore.getState();
      clearError();

      expect(useChatStore.getState().sendState).toEqual({ status: 'sending' });
    });
  });

  describe('loadConversations', () => {
    it('loads conversations from API', async () => {
      const mockConversations = [
        { id: '1', created_at: '2024-01-01', updated_at: '2024-01-01', preview: 'Hello' },
        { id: '2', created_at: '2024-01-02', updated_at: '2024-01-02', preview: 'World' },
      ];
      vi.mocked(api.getConversations).mockResolvedValue(mockConversations);

      const { loadConversations } = useChatStore.getState();
      await loadConversations();

      expect(useChatStore.getState().conversations).toEqual(mockConversations);
    });

    it('sets error on failure', async () => {
      vi.mocked(api.getConversations).mockRejectedValue(new Error('Network error'));

      const { loadConversations } = useChatStore.getState();
      await loadConversations();

      expect(useChatStore.getState().appError?.message).toBe('Failed to load conversations');
    });
  });

  describe('newChat', () => {
    it('resets state for a new conversation', () => {
      // Set up existing state
      useChatStore.setState({
        currentConversationId: 'old-id',
        messages: [{ id: 1, conversation_id: 'old-id', role: 'user', content: 'Hello' }],
        sendState: { status: 'error', error: 'Some error' },
        appError: { message: 'Some error', timestamp: Date.now() },
      });
      localStorageMock.setItem('current_conversation_id', 'old-id');

      const { newChat } = useChatStore.getState();
      newChat();

      const state = useChatStore.getState();
      expect(state.currentConversationId).toBeNull();
      expect(state.messages).toEqual([]);
      expect(state.sendState).toEqual({ status: 'idle' });
      expect(state.appError).toBeNull();
      expect(localStorageMock.getItem('current_conversation_id')).toBeNull();
    });

    it('does not call API until first message is sent', () => {
      const { newChat } = useChatStore.getState();
      newChat();

      expect(api.createConversation).not.toHaveBeenCalled();
    });
  });

  describe('selectConversation', () => {
    it('loads conversation messages', async () => {
      const mockMessages = [
        { id: 1, conversation_id: 'conv-1', role: 'user' as const, content: 'Hello' },
        { id: 2, conversation_id: 'conv-1', role: 'assistant' as const, content: 'Hi there!' },
      ];
      vi.mocked(api.getConversation).mockResolvedValue({
        id: 'conv-1',
        created_at: '2024-01-01',
        updated_at: '2024-01-01',
        preview: null,
        messages: mockMessages,
      });

      const { selectConversation } = useChatStore.getState();
      await selectConversation('conv-1');

      const state = useChatStore.getState();
      expect(state.currentConversationId).toBe('conv-1');
      expect(state.messages).toEqual(mockMessages);
      expect(localStorageMock.getItem('current_conversation_id')).toBe('conv-1');
    });
  });

  describe('deleteConversation', () => {
    it('deletes conversation and removes from list', async () => {
      useChatStore.setState({
        conversations: [
          { id: 'conv-1', created_at: '2024-01-01', updated_at: '2024-01-01', preview: null },
          { id: 'conv-2', created_at: '2024-01-02', updated_at: '2024-01-02', preview: null },
        ],
        currentConversationId: 'conv-1',
      });
      vi.mocked(api.deleteConversation).mockResolvedValue();

      const { deleteConversation } = useChatStore.getState();
      await deleteConversation('conv-1');

      const state = useChatStore.getState();
      expect(state.conversations).toHaveLength(1);
      expect(state.conversations[0].id).toBe('conv-2');
      expect(state.currentConversationId).toBeNull();
      expect(state.messages).toEqual([]);
    });

    it('keeps currentConversationId if deleting different conversation', async () => {
      useChatStore.setState({
        conversations: [
          { id: 'conv-1', created_at: '2024-01-01', updated_at: '2024-01-01', preview: null },
          { id: 'conv-2', created_at: '2024-01-02', updated_at: '2024-01-02', preview: null },
        ],
        currentConversationId: 'conv-1',
        messages: [{ id: 1, conversation_id: 'conv-1', role: 'user' as const, content: 'Hello' }],
      });
      vi.mocked(api.deleteConversation).mockResolvedValue();

      const { deleteConversation } = useChatStore.getState();
      await deleteConversation('conv-2');

      const state = useChatStore.getState();
      expect(state.currentConversationId).toBe('conv-1');
      expect(state.messages).toHaveLength(1);
    });
  });

  describe('sendMessage', () => {
    it('requires apiKey', async () => {
      useChatStore.setState({ apiKey: '' });

      const { sendMessage } = useChatStore.getState();
      await sendMessage('Hello');

      expect(useChatStore.getState().sendState).toEqual({
        status: 'error',
        error: 'Enter "demo" or an OpenAI API key',
      });
    });

    it('ignores empty messages', async () => {
      useChatStore.setState({ apiKey: 'demo' });

      const { sendMessage } = useChatStore.getState();
      await sendMessage('   ');

      expect(api.sendMessage).not.toHaveBeenCalled();
    });

    it('creates conversation if none exists', async () => {
      const mockConversation = {
        id: 'new-conv',
        created_at: '2024-01-01',
        updated_at: '2024-01-01',
        preview: null,
      };
      vi.mocked(api.createConversation).mockResolvedValue(mockConversation);
      vi.mocked(api.sendMessage).mockResolvedValue({
        userMessage: {
          id: 1,
          conversation_id: 'new-conv',
          role: 'user' as const,
          content: 'Hello',
        },
        assistantMessage: {
          id: 2,
          conversation_id: 'new-conv',
          role: 'assistant' as const,
          content: 'Hi!',
        },
      });
      vi.mocked(api.getConversations).mockResolvedValue([mockConversation]);

      useChatStore.setState({ apiKey: 'demo', currentConversationId: null });

      const { sendMessage } = useChatStore.getState();
      await sendMessage('Hello');

      expect(api.createConversation).toHaveBeenCalled();
      expect(api.sendMessage).toHaveBeenCalledWith('new-conv', 'Hello', 'demo');
    });

    it('sends message and updates state', async () => {
      vi.mocked(api.sendMessage).mockResolvedValue({
        userMessage: { id: 1, conversation_id: 'conv-1', role: 'user' as const, content: 'Hello' },
        assistantMessage: {
          id: 2,
          conversation_id: 'conv-1',
          role: 'assistant' as const,
          content: 'Hi!',
        },
      });
      vi.mocked(api.getConversations).mockResolvedValue([]);

      useChatStore.setState({ apiKey: 'demo', currentConversationId: 'conv-1', messages: [] });

      const { sendMessage } = useChatStore.getState();
      await sendMessage('Hello');

      const state = useChatStore.getState();
      expect(state.messages).toHaveLength(2);
      expect(state.messages[1].content).toBe('Hi!');
      expect(state.sendState).toEqual({ status: 'idle' });
    });

    it('handles send error', async () => {
      vi.mocked(api.sendMessage).mockRejectedValue(new Error('API error'));

      useChatStore.setState({ apiKey: 'demo', currentConversationId: 'conv-1', messages: [] });

      const { sendMessage } = useChatStore.getState();
      await sendMessage('Hello');

      const state = useChatStore.getState();
      expect(state.sendState).toEqual({ status: 'error', error: 'API error' });
      expect(state.messages).toEqual([]);
    });
  });
});
