import { useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useChatStore } from '@/store/chatStore';
import { Conversation } from '@/types';
import { SidebarIcon, TrashIcon, PencilIcon, Button, IconButton } from '@/components/ui';

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getConversationTitle(conv: Conversation): string {
  if (conv.preview) {
    return conv.preview.length > 40 ? conv.preview.slice(0, 40) + '...' : conv.preview;
  }

  return 'New conversation';
}

export function MobileSidebarToggle() {
  const { sidebarOpen, toggleSidebar } = useChatStore(
    useShallow((s) => ({ sidebarOpen: s.sidebarOpen, toggleSidebar: s.toggleSidebar }))
  );

  return (
    <IconButton
      onClick={toggleSidebar}
      aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
      aria-expanded={sidebarOpen}
      className="md:hidden"
    >
      <SidebarIcon open={sidebarOpen} />
    </IconButton>
  );
}

// Desktop
function CollapsedSidebar() {
  const { toggleSidebar, newChat, messages } = useChatStore(
    useShallow((s) => ({
      toggleSidebar: s.toggleSidebar,
      newChat: s.newChat,
      messages: s.messages,
    }))
  );
  const isOnLandingPage = messages.length === 0;

  return (
    <div className="hidden md:flex h-full w-14 bg-slate-900 border-r border-slate-700 flex-col items-center py-3 gap-2 shrink-0">
      <IconButton
        onClick={toggleSidebar}
        aria-label="Open sidebar"
        className="text-slate-300 hover:text-white hover:bg-slate-700"
      >
        <SidebarIcon open={false} />
      </IconButton>
      <IconButton
        onClick={() => newChat()}
        aria-label="New chat"
        disabled={isOnLandingPage}
        className="text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
      >
        <PencilIcon />
      </IconButton>
    </div>
  );
}

export function Sidebar() {
  const {
    conversations,
    currentConversationId,
    apiKey,
    setApiKey,
    selectConversation,
    deleteConversation,
    deleteAllConversations,
    newChat,
    messages,
    sidebarOpen,
    toggleSidebar,
  } = useChatStore(
    useShallow((s) => ({
      conversations: s.conversations,
      currentConversationId: s.currentConversationId,
      apiKey: s.apiKey,
      setApiKey: s.setApiKey,
      selectConversation: s.selectConversation,
      deleteConversation: s.deleteConversation,
      deleteAllConversations: s.deleteAllConversations,
      newChat: s.newChat,
      messages: s.messages,
      sidebarOpen: s.sidebarOpen,
      toggleSidebar: s.toggleSidebar,
    }))
  );
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [showDeleteAllConfirm, setShowDeleteAllConfirm] = useState(false);
  const isOnLandingPage = messages.length === 0;

  const handleConfirmDelete = (id: string) => {
    void deleteConversation(id);
    setPendingDeleteId(null);
  };

  const handleCancelDelete = () => {
    setPendingDeleteId(null);
  };

  // Desktop closed: show collapsed icon strip
  // Mobile closed: show nothing (toggle is in header)
  if (!sidebarOpen) {
    return <CollapsedSidebar />;
  }

  return (
    <>
      {/* Mobile backdrop */}
      <div
        className="md:hidden fixed inset-0 bg-black/50 z-40"
        onClick={toggleSidebar}
        aria-hidden="true"
      />
      <aside
        className="
          h-full bg-slate-900 text-white flex flex-col border-r border-slate-700
          shrink-0 w-72
          md:relative md:z-auto
          fixed z-50 top-0 left-0
        "
        aria-label="Chat sidebar"
      >
        {/* Header with toggle and new chat */}
        <div className="p-3 border-b border-slate-700 shrink-0 flex items-center gap-2">
          <IconButton
            onClick={toggleSidebar}
            aria-label="Close sidebar"
            className="text-slate-300 hover:text-white hover:bg-slate-700"
          >
            <SidebarIcon open={true} />
          </IconButton>
          <IconButton
            onClick={() => newChat()}
            aria-label="New chat"
            disabled={isOnLandingPage}
            className="text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
          >
            <PencilIcon />
          </IconButton>
        </div>

        {/* Conversation list */}
        <nav className="flex-1 overflow-y-auto p-2 min-h-0" aria-label="Conversation history">
          <ul role="list" className="space-y-1">
            {conversations.map((conv) => {
              const isActive = currentConversationId === conv.id;
              const title = getConversationTitle(conv);
              const isPendingDelete = pendingDeleteId === conv.id;

              return (
                <li key={conv.id}>
                  {isPendingDelete ? (
                    <div className="w-full p-3 rounded-lg bg-red-900/30 flex flex-col gap-2">
                      <span className="text-sm text-red-300">Delete?</span>
                      <span className="text-xs text-slate-400">This cannot be undone</span>
                      <div className="flex gap-2 justify-end">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleConfirmDelete(conv.id)}
                        >
                          Delete
                        </Button>
                        <Button variant="secondary" size="sm" onClick={handleCancelDelete}>
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`
                        w-full rounded-lg flex items-center gap-1 group
                        ${isActive ? 'bg-slate-700' : 'hover:bg-slate-800'}
                        transition-all
                      `}
                    >
                      <button
                        onClick={() => void selectConversation(conv.id)}
                        className="flex-1 p-3 text-left min-w-0 rounded-lg
                                   active:bg-slate-600 active:scale-[0.98]
                                   focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        aria-current={isActive ? 'true' : undefined}
                        aria-label={`${title} - ${formatDate(conv.updated_at)}`}
                      >
                        <span className="block text-sm truncate" title={conv.preview || undefined}>
                          {title}
                        </span>
                        <span className="block text-xs text-slate-400 mt-0.5">
                          {formatDate(conv.updated_at)}
                        </span>
                      </button>
                      <IconButton
                        onClick={() => setPendingDeleteId(conv.id)}
                        variant="danger"
                        className="shrink-0 p-1.5 mr-2 opacity-0 group-hover:opacity-100 focus:opacity-100"
                        aria-label={`Delete conversation: ${title}`}
                      >
                        <TrashIcon />
                      </IconButton>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {conversations.length > 1 && (
            <div className="mt-4 pt-4 border-t border-slate-700">
              {showDeleteAllConfirm ? (
                <div className="p-3 rounded-lg bg-red-900/30 flex flex-col gap-2">
                  <span className="text-sm text-red-300">Delete all conversations?</span>
                  <span className="text-xs text-slate-400">This cannot be undone</span>
                  <div className="flex gap-2 justify-end">
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => {
                        void deleteAllConversations();
                        setShowDeleteAllConfirm(false);
                      }}
                    >
                      Delete All
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowDeleteAllConfirm(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowDeleteAllConfirm(true)}
                  className="w-full text-left px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Delete all conversations
                </button>
              )}
            </div>
          )}
        </nav>

        {/* API Key input */}
        <form
          className="p-3 border-t border-slate-700 shrink-0"
          onSubmit={(e) => e.preventDefault()}
        >
          <label htmlFor="apiKey" className="block text-xs text-slate-400 mb-2">
            API Key (or &quot;demo&quot;)
          </label>
          <input
            id="apiKey"
            type="password"
            autoComplete="off"
            className="w-full px-3 py-2 text-sm bg-slate-800 border border-slate-600 rounded-md
                       text-white placeholder-slate-500
                       focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            placeholder="demo or sk-..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            aria-label="OpenAI API Key"
          />
        </form>
      </aside>
    </>
  );
}
