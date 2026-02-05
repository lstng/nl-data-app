import { useEffect } from 'react';
import { Sidebar, ChatArea } from '@/components';
import { useChatStore } from '@/store/chatStore';

function App() {
  const loadConversations = useChatStore((s) => s.loadConversations);

  useEffect(() => {
    void loadConversations();
  }, [loadConversations]);

  return (
    <div className="h-full w-full flex">
      <Sidebar />
      <div className="flex-1 h-full min-w-0">
        <ChatArea />
      </div>
    </div>
  );
}

export default App;
