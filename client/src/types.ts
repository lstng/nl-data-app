export type Role = 'user' | 'assistant';

export interface Message {
  id?: number;
  conversation_id: string;
  role: Role;
  content: string;
  created_at?: string;
}

export interface Conversation {
  id: string;
  created_at: string;
  updated_at: string;
  preview: string | null;
  messages?: Message[];
}

export type SendMessageState =
  | { status: 'idle' }
  | { status: 'sending' }
  | { status: 'error'; error: string };

export type AppError = { message: string; timestamp: number } | null;
