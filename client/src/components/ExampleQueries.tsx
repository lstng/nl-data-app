import { useChatStore } from '@/store/chatStore';
import { Button } from '@/components/ui';

const DEMO_QUERIES = [
  'How many partners are there?',
  'Which cities have the most partners?',
  'What is the gender breakdown?',
  'Show me partners from Vienna',
  'Search for someone named Josef',
];

const OPENAI_QUERIES = [
  'How many business partners are in the dataset?',
  'Show me partners from Salzburg',
  'What is the age distribution?',
  'Find partners with mobile phones',
  'Who is the oldest partner?',
  'Which cities have the most partners?',
];

export function ExampleQueries() {
  const sendMessage = useChatStore((s) => s.sendMessage);
  const apiKey = useChatStore((s) => s.apiKey);
  const isDemoMode = apiKey === 'demo';
  const queries = isDemoMode ? DEMO_QUERIES : OPENAI_QUERIES;

  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-4">
      <h3 className="text-xl md:text-2xl font-semibold text-gray-800 mb-2">
        Ask questions about your data
      </h3>
      <p className="text-gray-500 max-w-md mb-6 text-sm md:text-base">
        This app lets you query business partner data from a DMS export using natural language.
        {isDemoMode
          ? ' Demo mode supports a limited set of queries.'
          : ' Enter your OpenAI API key and start asking questions!'}
      </p>
      <div
        className="flex flex-wrap gap-2 md:gap-3 justify-center max-w-2xl"
        role="group"
        aria-label="Example queries"
      >
        {queries.map((query) => {
          return (
            <Button
              key={query}
              variant="outline"
              size="sm"
              onClick={() => void sendMessage(query)}
              className="rounded-full"
            >
              {query}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
