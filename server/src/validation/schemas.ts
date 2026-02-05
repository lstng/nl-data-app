import { z } from 'zod';

export const sendMessageSchema = z.object({
  message: z.string().min(1, 'Message is required').max(10000, 'Message too long'),
  apiKey: z.string().min(1, 'API key is required'),
});

export const conversationIdSchema = z.object({
  id: z.string().uuid('Invalid conversation ID'),
});
