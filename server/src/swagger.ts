import swaggerJsdoc from 'swagger-jsdoc';
import { config } from '@/config';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Natural Language Data API',
      version: '1.0.0',
      description: 'API for querying business partner data using natural language',
    },
    servers: [
      {
        url: `http://localhost:${config.port}/api`,
        description: 'Development server',
      },
    ],
    components: {
      schemas: {
        Conversation: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
            preview: { type: 'string', nullable: true },
          },
        },
        Message: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            conversation_id: { type: 'string', format: 'uuid' },
            role: { type: 'string', enum: ['user', 'assistant'] },
            content: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        SendMessageRequest: {
          type: 'object',
          required: ['message', 'apiKey'],
          properties: {
            message: {
              type: 'string',
              minLength: 1,
              maxLength: 10000,
              description: 'The user message to send',
            },
            apiKey: {
              type: 'string',
              description: 'OpenAI key (sk-...) or "demo"',
            },
          },
        },
        SendMessageResponse: {
          type: 'object',
          properties: {
            userMessage: { $ref: '#/components/schemas/Message' },
            assistantMessage: { $ref: '#/components/schemas/Message' },
          },
        },
        Error: {
          type: 'object',
          properties: {
            error: { type: 'string' },
          },
        },
      },
    },
  },
  apis: ['./src/routes/*.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
