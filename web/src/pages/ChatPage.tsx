import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Sidebar } from '../components/sidebar/Sidebar';
import { ChatWindow } from '../components/chat/ChatWindow';
import { useChatStore } from '../store/chatStore';
import { useAuthStore } from '../store/authStore';
import { useSocket } from '../hooks/useSocket';
import { api } from '../services/api';

export function ChatPage() {
  const { conversationId } = useParams();
  const navigate = useNavigate();
  const setConversations = useChatStore((s) => s.setConversations);
  const setActiveConversation = useChatStore((s) => s.setActiveConversation);
  const setOnlineUsers = useChatStore((s) => s.setOnlineUsers);
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const user = useAuthStore((s) => s.user);
  const loadFromStorage = useAuthStore((s) => s.loadFromStorage);

  // Initialize socket connection
  useSocket();

  useEffect(() => {
    loadFromStorage();
  }, [loadFromStorage]);

  // Load conversations on mount
  useEffect(() => {
    const loadConversations = async () => {
      try {
        const conversations = await api.getConversations();
        setConversations(conversations);

        const onlineUserIds = await api.getOnlineUsers();
        setOnlineUsers(onlineUserIds);
      } catch (err) {
        console.error('Failed to load conversations:', err);
      }
    };

    loadConversations();
  }, [setConversations, setOnlineUsers]);

  // Set active conversation from URL - synchronously derive from param
  useEffect(() => {
    if (conversationId) {
      setActiveConversation(conversationId);
    } else {
      setActiveConversation(null);
    }
  }, [conversationId, setActiveConversation]);

  const handleSelectConversation = (id: string) => {
    // Set active conversation immediately (don't wait for useEffect)
    setActiveConversation(id);
    navigate(`/chat/${id}`);
  };

  // Use URL param directly as fallback (avoids 1-frame flash)
  const currentConversationId = activeConversationId || conversationId || null;

  return (
    <div style={styles.container}>
      <Sidebar
        activeConversationId={currentConversationId}
        onSelectConversation={handleSelectConversation}
      />
      <div style={styles.main}>
        {currentConversationId ? (
          <ChatWindow conversationId={currentConversationId} />
        ) : (
          <div style={styles.empty}>
            <div style={styles.emptyContent}>
              <div style={styles.emptyIcon}>💬</div>
              <h2 style={styles.emptyTitle}>Welcome to MSG</h2>
              <p style={styles.emptyText}>
                Select a conversation or start a new chat
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    height: '100vh',
    width: '100%',
    overflow: 'hidden',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    minWidth: 0,
  },
  empty: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: '#f7f8fa',
  },
  emptyContent: {
    textAlign: 'center' as const,
  },
  emptyIcon: {
    fontSize: '64px',
    marginBottom: '16px',
  },
  emptyTitle: {
    fontSize: '24px',
    fontWeight: 600,
    color: '#1a1a2e',
    marginBottom: '8px',
  },
  emptyText: {
    fontSize: '15px',
    color: '#6b7280',
  },
};
