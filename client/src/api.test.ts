import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getConversations,
  createConversation,
  getConversation,
  deleteConversation,
  deleteAllConversations,
  sendMessage,
} from './api';

const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

function mockResponse(data: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: () => Promise.resolve(data),
  };
}

describe('api', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  describe('getConversations', () => {
    it('fetches conversations successfully', async () => {
      const conversations = [{ id: '1', created_at: '', updated_at: '', preview: null }];
      mockFetch.mockResolvedValue(mockResponse(conversations));

      const result = await getConversations();

      expect(mockFetch).toHaveBeenCalledWith('/api/conversations');
      expect(result).toEqual(conversations);
    });

    it('throws on error response', async () => {
      mockFetch.mockResolvedValue(mockResponse({}, false, 500));

      await expect(getConversations()).rejects.toThrow('Failed to fetch conversations');
    });
  });

  describe('createConversation', () => {
    it('creates conversation successfully', async () => {
      const conversation = { id: 'new-id', created_at: '', updated_at: '', preview: null };
      mockFetch.mockResolvedValue(mockResponse(conversation));

      const result = await createConversation();

      expect(mockFetch).toHaveBeenCalledWith('/api/conversations', { method: 'POST' });
      expect(result).toEqual(conversation);
    });

    it('throws on error response', async () => {
      mockFetch.mockResolvedValue(mockResponse({}, false, 500));

      await expect(createConversation()).rejects.toThrow('Failed to create conversation');
    });
  });

  describe('getConversation', () => {
    it('fetches conversation with messages', async () => {
      const conversation = {
        id: '123',
        created_at: '',
        updated_at: '',
        messages: [{ id: 1, conversation_id: '123', role: 'user', content: 'Hello' }],
      };
      mockFetch.mockResolvedValue(mockResponse(conversation));

      const result = await getConversation('123');

      expect(mockFetch).toHaveBeenCalledWith('/api/conversations/123');
      expect(result).toEqual(conversation);
    });

    it('throws on error response', async () => {
      mockFetch.mockResolvedValue(mockResponse({}, false, 404));

      await expect(getConversation('123')).rejects.toThrow('Failed to fetch conversation');
    });
  });

  describe('deleteConversation', () => {
    it('deletes conversation successfully', async () => {
      mockFetch.mockResolvedValue(mockResponse({ success: true }));

      await deleteConversation('123');

      expect(mockFetch).toHaveBeenCalledWith('/api/conversations/123', { method: 'DELETE' });
    });

    it('throws on error response', async () => {
      mockFetch.mockResolvedValue(mockResponse({}, false, 500));

      await expect(deleteConversation('123')).rejects.toThrow('Failed to delete conversation');
    });
  });

  describe('deleteAllConversations', () => {
    it('deletes all conversations successfully', async () => {
      mockFetch.mockResolvedValue(mockResponse({ deleted: 5 }));

      const result = await deleteAllConversations();

      expect(mockFetch).toHaveBeenCalledWith('/api/conversations', { method: 'DELETE' });
      expect(result).toEqual({ deleted: 5 });
    });

    it('throws on error response', async () => {
      mockFetch.mockResolvedValue(mockResponse({}, false, 500));

      await expect(deleteAllConversations()).rejects.toThrow('Failed to delete conversations');
    });
  });

  describe('sendMessage', () => {
    it('sends message successfully', async () => {
      const response = {
        userMessage: { id: 1, conversation_id: '123', role: 'user', content: 'Hello' },
        assistantMessage: { id: 2, conversation_id: '123', role: 'assistant', content: 'Hi!' },
      };
      mockFetch.mockResolvedValue(mockResponse(response));

      const result = await sendMessage('123', 'Hello', 'demo');

      expect(mockFetch).toHaveBeenCalledWith('/api/conversations/123/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'Hello', apiKey: 'demo' }),
      });
      expect(result).toEqual(response);
    });

    it('throws with server error message', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 401,
        json: () => Promise.resolve({ error: 'Invalid API key' }),
      });

      await expect(sendMessage('123', 'Hello', 'bad-key')).rejects.toThrow('Invalid API key');
    });

    it('throws default message if no error in response', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: () => Promise.resolve({}),
      });

      await expect(sendMessage('123', 'Hello', 'demo')).rejects.toThrow('Failed to send message');
    });
  });
});
