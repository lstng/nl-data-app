import { BusinessPartner } from '@/xmlParser';
import { ChatMessage } from '@/llm/types';
import { handleDemoQuery } from '@/llm/demo';
import { queryWithOpenAI } from '@/llm/openai';

export type { ChatMessage } from '@/llm/types';

export async function queryWithLLM(
  apiKey: string,
  question: string,
  partners: BusinessPartner[],
  conversationHistory: ChatMessage[]
): Promise<string> {
  if (apiKey === 'demo' || apiKey === 'mock') {
    return handleDemoQuery(question, partners, conversationHistory);
  }

  if (apiKey.startsWith('sk-')) {
    return queryWithOpenAI(apiKey, question, partners, conversationHistory);
  }

  throw new Error('Invalid API key format. Use OpenAI (sk-...) key or "demo".');
}
