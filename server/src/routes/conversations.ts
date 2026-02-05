import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  createConversation,
  getConversation,
  getAllConversationsWithPreview,
  deleteConversation,
  deleteAllConversations,
  addMessage,
  getMessages,
} from '@/db';
import { parseBusinessPartnersXml } from '@/xmlParser';
import { queryWithLLM } from '@/llm';
import { validate } from '@/middleware';
import { sendMessageSchema, conversationIdSchema } from '@/validation/schemas';

const router = Router();

/**
 * @openapi
 * /conversations:
 *   get:
 *     summary: Get all conversations
 *     description: Returns all conversations with a preview of the last message
 *     tags:
 *       - Conversations
 *     responses:
 *       200:
 *         description: List of conversations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Conversation'
 */
router.get('/', (_req, res, next) => {
  try {
    const conversations = getAllConversationsWithPreview();
    res.json(conversations);
  } catch (error) {
    next(error);
  }
});

/**
 * @openapi
 * /conversations:
 *   delete:
 *     summary: Delete all conversations
 *     description: Deletes all conversations and their messages
 *     tags:
 *       - Conversations
 *     responses:
 *       200:
 *         description: All conversations deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 deleted:
 *                   type: number
 */
router.delete('/', (_req, res, next) => {
  try {
    const deleted = deleteAllConversations();
    res.json({ success: true, deleted });
  } catch (error) {
    next(error);
  }
});

/**
 * @openapi
 * /conversations:
 *   post:
 *     summary: Create a new conversation
 *     description: Creates a new empty conversation
 *     tags:
 *       - Conversations
 *     responses:
 *       200:
 *         description: The created conversation
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Conversation'
 */
router.post('/', (_req, res, next) => {
  try {
    const id = uuidv4();
    const conversation = createConversation(id);
    res.json(conversation);
  } catch (error) {
    next(error);
  }
});

/**
 * @openapi
 * /conversations/{id}:
 *   get:
 *     summary: Get a conversation
 *     description: Returns a conversation with all its messages
 *     tags:
 *       - Conversations
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Conversation ID
 *     responses:
 *       200:
 *         description: Conversation with messages
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/Conversation'
 *                 - type: object
 *                   properties:
 *                     messages:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Message'
 *       400:
 *         description: Invalid conversation ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       404:
 *         description: Conversation not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get('/:id', validate(conversationIdSchema, 'params'), (req, res, next) => {
  try {
    const conversation = getConversation(req.params.id);
    if (!conversation) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const messages = getMessages(req.params.id);
    res.json({ ...conversation, messages });
  } catch (error) {
    next(error);
  }
});

/**
 * @openapi
 * /conversations/{id}:
 *   delete:
 *     summary: Delete a conversation
 *     description: Deletes a conversation and all its messages
 *     tags:
 *       - Conversations
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Conversation ID
 *     responses:
 *       200:
 *         description: Conversation deleted
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *       400:
 *         description: Invalid conversation ID
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.delete('/:id', validate(conversationIdSchema, 'params'), (req, res, next) => {
  try {
    deleteConversation(req.params.id);
    res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

/**
 * @openapi
 * /conversations/{id}/messages:
 *   post:
 *     summary: Send a message
 *     description: Send a message and get an AI response. Use apiKey "demo" for demo mode.
 *     tags:
 *       - Messages
 *     parameters:
 *       - name: id
 *         in: path
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Conversation ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/SendMessageRequest'
 *           examples:
 *             demo:
 *               summary: Demo mode
 *               value:
 *                 message: "How many partners are there?"
 *                 apiKey: "demo"
 *             openai:
 *               summary: OpenAI
 *               value:
 *                 message: "Show partners from Berlin"
 *                 apiKey: "sk-..."
 *     responses:
 *       200:
 *         description: Message sent and AI response received
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SendMessageResponse'
 *       400:
 *         description: Invalid request
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Invalid API key
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.post(
  '/:id/messages',
  validate(conversationIdSchema, 'params'),
  validate(sendMessageSchema, 'body'),
  async (req, res, next) => {
    try {
      const { message, apiKey } = req.body;

      let conversation = getConversation(req.params.id);
      if (!conversation) {
        conversation = createConversation(req.params.id);
      }

      // Save user message
      const userMessage = addMessage({
        conversation_id: req.params.id,
        role: 'user',
        content: message,
      });

      // Get conversation history for context
      const history = getMessages(req.params.id)
        .slice(0, -1)
        .map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content }));

      // Get partners data and query LLM
      const partners = await parseBusinessPartnersXml();
      const aiResponse = await queryWithLLM(apiKey, message, partners, history);

      // Save assistant message
      const assistantMessage = addMessage({
        conversation_id: req.params.id,
        role: 'assistant',
        content: aiResponse,
      });

      res.json({ userMessage, assistantMessage });
    } catch (error) {
      const err = error as { status?: number; code?: string; message?: string };

      if (err?.status === 401 || err?.code === 'invalid_api_key') {
        res.status(401).json({ error: 'Invalid API key' });
        return;
      }

      next(error);
    }
  }
);

export default router;
