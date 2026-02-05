import { Conversation, Message } from '@/types';

const API_BASE = '/api';

export async function getConversations(): Promise<Conversation[]> {
  const response = await fetch(`${API_BASE}/conversations`);

  if (!response.ok) {
    throw new Error('Failed to fetch conversations');
  }

  return response.json();
}

export async function createConversation(): Promise<Conversation> {
  const response = await fetch(`${API_BASE}/conversations`, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error('Failed to create conversation');
  }

  return response.json();
}

export async function getConversation(id: string): Promise<Conversation & { messages: Message[] }> {
  const response = await fetch(`${API_BASE}/conversations/${id}`);

  if (!response.ok) {
    throw new Error('Failed to fetch conversation');
  }

  return response.json();
}

export async function deleteConversation(id: string): Promise<void> {
  const response = await fetch(`${API_BASE}/conversations/${id}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete conversation');
  }
}

export async function deleteAllConversations(): Promise<{ deleted: number }> {
  const response = await fetch(`${API_BASE}/conversations`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete conversations');
  }

  return response.json();
}

export async function sendMessage(
  conversationId: string,
  message: string,
  apiKey: string
): Promise<{ userMessage: Message; assistantMessage: Message }> {
  const response = await fetch(`${API_BASE}/conversations/${conversationId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ message, apiKey }),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to send message');
  }

  return response.json();
}
