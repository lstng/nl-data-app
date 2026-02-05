import { describe, it, expect } from 'vitest';
import request from 'supertest';
import express from 'express';
import cors from 'cors';
import routes from '@/routes';
import { errorHandler, notFoundHandler } from '@/middleware';

const app = express();
app.use(cors());
app.use(express.json());
app.use('/api', routes);
app.use(notFoundHandler);
app.use(errorHandler);

describe('API Integration Tests', () => {
  let conversationId: string;

  describe('Health Check', () => {
    it('GET /api/health returns ok status', async () => {
      const response = await request(app).get('/api/health');

      expect(response.status).toBe(200);
      expect(response.body.status).toBe('ok');
      expect(response.body.timestamp).toBeDefined();
    });
  });

  describe('Conversations', () => {
    it('POST /api/conversations creates a new conversation', async () => {
      const response = await request(app).post('/api/conversations');

      expect(response.status).toBe(200);
      expect(response.body.id).toBeDefined();
      expect(response.body.created_at).toBeDefined();

      conversationId = response.body.id;
    });

    it('GET /api/conversations returns all conversations', async () => {
      const response = await request(app).get('/api/conversations');

      expect(response.status).toBe(200);
      expect(Array.isArray(response.body)).toBe(true);
    });

    it('GET /api/conversations/:id returns a specific conversation', async () => {
      const response = await request(app).get(`/api/conversations/${conversationId}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(conversationId);
      expect(response.body.messages).toBeDefined();
      expect(Array.isArray(response.body.messages)).toBe(true);
    });

    it('GET /api/conversations/:id returns 404 for non-existent conversation', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000';
      const response = await request(app).get(`/api/conversations/${fakeId}`);

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Conversation not found');
    });

    it('GET /api/conversations/:id returns 400 for invalid UUID', async () => {
      const response = await request(app).get('/api/conversations/invalid-id');

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Invalid conversation ID');
    });

    it('DELETE /api/conversations/:id deletes a conversation', async () => {
      // Create a conversation to delete
      const createResponse = await request(app).post('/api/conversations');
      const idToDelete = createResponse.body.id;

      const response = await request(app).delete(`/api/conversations/${idToDelete}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);

      // Verify it's deleted
      const getResponse = await request(app).get(`/api/conversations/${idToDelete}`);
      expect(getResponse.status).toBe(404);
    });
  });

  describe('Messages', () => {
    it('POST /api/conversations/:id/messages validates required fields', async () => {
      const response = await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .send({});

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    it('POST /api/conversations/:id/messages validates API key', async () => {
      const response = await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .send({ message: 'Hello' });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    it('POST /api/conversations/:id/messages validates message length', async () => {
      const response = await request(app)
        .post(`/api/conversations/${conversationId}/messages`)
        .send({ message: '', apiKey: 'test-key' });

      expect(response.status).toBe(400);
      expect(response.body.error).toContain('Message is required');
    });
  });

  describe('404 Handler', () => {
    it('returns 404 for unknown routes', async () => {
      const response = await request(app).get('/api/unknown-route');

      expect(response.status).toBe(404);
      expect(response.body.error).toBe('Not found');
    });
  });
});
