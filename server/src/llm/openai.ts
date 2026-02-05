import OpenAI from 'openai';
import { BusinessPartner } from '@/xmlParser';
import { ChatMessage } from '@/llm/types';
import { openaiTools, executeFunctionCall, getSystemPrompt } from '@/llm/tools';

export async function queryWithOpenAI(
  apiKey: string,
  question: string,
  partners: BusinessPartner[],
  history: ChatMessage[]
): Promise<string> {
  const openai = new OpenAI({ apiKey });

  const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
    { role: 'system', content: getSystemPrompt(partners) },
    ...history.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
    { role: 'user', content: question },
  ];

  let response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages,
    tools: openaiTools,
    tool_choice: 'auto',
  });

  while (response.choices[0]?.message?.tool_calls) {
    const toolCalls = response.choices[0].message.tool_calls;
    messages.push(response.choices[0].message);

    for (const tc of toolCalls) {
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(tc.function.arguments);
      } catch {
        args = {};
      }
      const result = executeFunctionCall(tc.function.name, args, partners);
      messages.push({ role: 'tool', tool_call_id: tc.id, content: JSON.stringify(result) });
    }

    response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages,
      tools: openaiTools,
      tool_choice: 'auto',
    });
  }

  return response.choices[0]?.message?.content || 'No response.';
}
