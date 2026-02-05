import { create } from 'zustand';
import { Conversation, Message, SendMessageState, AppError } from '@/types';
import {
  getConversations,
  createConversation,
  getConversation,
  deleteConversation as deleteConversationApi,
  deleteAllConversations as deleteAllConversationsApi,
  sendMessage as sendMessageApi,
} from '@/api';

const STORAGE_KEYS = {
  API_KEY: 'llm_api_key',
  CONVERSATION_ID: 'current_conversation_id',
} as const;

interface ChatState {
  conversations: Conversation[];
  currentConversationId: string | null;
  messages: Message[];
  sendState: SendMessageState;
  appError: AppError;
  apiKey: string;
  sidebarOpen: boolean;
}

interface ChatActions {
  setApiKey: (key: string) => void;
  clearError: () => void;
  loadConversations: () => Promise<void>;
  newChat: () => void;
  selectConversation: (id: string) => Promise<void>;
  deleteConversation: (id: string) => Promise<void>;
  deleteAllConversations: () => Promise<void>;
  sendMessage: (text: string) => Promise<void>;
  toggleSidebar: () => void;
  closeSidebar: () => void;
}

type ChatStore = ChatState & ChatActions;

const getInitialApiKey = () => {
  if (typeof window === 'undefined') {
    return '';
  }

  return localStorage.getItem(STORAGE_KEYS.API_KEY) || '';
};

const getInitialConversationId = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return localStorage.getItem(STORAGE_KEYS.CONVERSATION_ID) || null;
};

const isMobile = () => {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.innerWidth < 768;
};

export const useChatStore = create<ChatStore>((set, get) => ({
  // State
  conversations: [],
  currentConversationId: getInitialConversationId(),
  messages: [],
  sendState: { status: 'idle' },
  appError: null,
  apiKey: getInitialApiKey(),
  sidebarOpen: !isMobile(),

  // Actions
  setApiKey: (key) => {
    localStorage.setItem(STORAGE_KEYS.API_KEY, key);
    set({ apiKey: key });
  },

  toggleSidebar: () => {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }));
  },

  closeSidebar: () => {
    set({ sidebarOpen: false });
  },

  clearError: () => {
    const { sendState } = get();
    set({
      appError: null,
      sendState: sendState.status === 'error' ? { status: 'idle' } : sendState,
    });
  },

  loadConversations: async () => {
    try {
      const conversations = await getConversations();
      const { currentConversationId, selectConversation } = get();
      set({ conversations });

      // If we have a saved conversation ID, load its messages
      if (currentConversationId && conversations.some((c) => c.id === currentConversationId)) {
        void selectConversation(currentConversationId);
      } else if (currentConversationId) {
        // Saved conversation no longer exists, clear it
        localStorage.removeItem(STORAGE_KEYS.CONVERSATION_ID);
        set({ currentConversationId: null });
      }
    } catch {
      set({ appError: { message: 'Failed to load conversations', timestamp: Date.now() } });
    }
  },

  newChat: () => {
    localStorage.removeItem(STORAGE_KEYS.CONVERSATION_ID);
    set({
      currentConversationId: null,
      messages: [],
      sendState: { status: 'idle' },
      appError: null,
    });
  },

  selectConversation: async (id) => {
    try {
      const conv = await getConversation(id);
      localStorage.setItem(STORAGE_KEYS.CONVERSATION_ID, id);
      set({
        currentConversationId: id,
        messages: conv.messages || [],
        sendState: { status: 'idle' },
        appError: null,
        ...(isMobile() && { sidebarOpen: false }),
      });
    } catch {
      set({ appError: { message: 'Failed to load conversation', timestamp: Date.now() } });
    }
  },

  deleteConversation: async (id) => {
    const { currentConversationId } = get();
    try {
      await deleteConversationApi(id);
      if (currentConversationId === id) {
        localStorage.removeItem(STORAGE_KEYS.CONVERSATION_ID);
      }
      set((state) => ({
        conversations: state.conversations.filter((c) => c.id !== id),
        ...(currentConversationId === id && {
          currentConversationId: null,
          messages: [],
        }),
      }));
    } catch {
      set({ appError: { message: 'Failed to delete conversation', timestamp: Date.now() } });
    }
  },

  deleteAllConversations: async () => {
    try {
      await deleteAllConversationsApi();
      localStorage.removeItem(STORAGE_KEYS.CONVERSATION_ID);
      set({
        conversations: [],
        currentConversationId: null,
        messages: [],
      });
    } catch {
      set({ appError: { message: 'Failed to delete conversations', timestamp: Date.now() } });
    }
  },

  sendMessage: async (text) => {
    if (!text.trim()) {
      return;
    }

    const { apiKey, currentConversationId, loadConversations } = get();

    if (!apiKey) {
      set({ sendState: { status: 'error', error: 'Enter "demo" or an OpenAI API key' } });
      return;
    }

    set({ sendState: { status: 'sending' } });

    let convId = currentConversationId;
    if (!convId) {
      try {
        const conv = await createConversation();
        convId = conv.id;
        localStorage.setItem(STORAGE_KEYS.CONVERSATION_ID, convId);
        set((state) => ({
          conversations: [conv, ...state.conversations],
          currentConversationId: convId,
        }));
      } catch {
        set({ sendState: { status: 'error', error: 'Failed to create conversation' } });
        return;
      }
    }

    const tempUserMessage: Message = {
      conversation_id: convId,
      role: 'user',
      content: text,
    };

    set((state) => ({ messages: [...state.messages, tempUserMessage] }));

    try {
      const { userMessage, assistantMessage } = await sendMessageApi(convId, text, apiKey);
      set((state) => ({
        messages: [...state.messages.slice(0, -1), userMessage, assistantMessage],
        sendState: { status: 'idle' },
      }));
      void loadConversations();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      set((state) => ({
        messages: state.messages.slice(0, -1),
        sendState: { status: 'error', error: errorMessage },
      }));
    }
  },
}));
