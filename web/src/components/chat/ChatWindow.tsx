import { useEffect, useState, useCallback, useRef } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useChatStore, ChatMessage } from '../../store/chatStore';
import { api } from '../../services/api';
import { ChatHeader } from './ChatHeader';
import { MessageList } from './MessageList';
import { MessageInput } from './MessageInput';

// Stable empty array to prevent zustand selector infinite re-render
const EMPTY_MESSAGES: ChatMessage[] = [];

interface ChatWindowProps {
  conversationId: string;
}

export function ChatWindow({ conversationId }: ChatWindowProps) {
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const fetchedConvRef = useRef(false);
  const messages = useChatStore(
    (s) => s.messages[conversationId] ?? EMPTY_MESSAGES,
  );
  const setMessages = useChatStore((s) => s.setMessages);
  const addMessages = useChatStore((s) => s.addMessages);
  const setConversations = useChatStore((s) => s.setConversations);
  const conversations = useChatStore((s) => s.conversations);
  const conversation = conversations.find((c) => c.id === conversationId);

  // Reset fetchedConv flag when conversationId changes
  useEffect(() => {
    fetchedConvRef.current = false;
  }, [conversationId]);

  // If conversation is not in store, refresh conversation list (once)
  useEffect(() => {
    if (!conversation && conversationId && !fetchedConvRef.current) {
      fetchedConvRef.current = true;
      const fetchConversations = async () => {
        try {
          const convs = await api.getConversations();
          setConversations(convs);
        } catch (err) {
          console.error('Failed to refresh conversations:', err);
        }
      };
      fetchConversations();
    }
  }, [conversation, conversationId, setConversations]);

  // Load initial messages
  useEffect(() => {
    const loadMessages = async () => {
      if (messages.length > 0) return; // Already loaded

      setLoading(true);
      try {
        const result = await api.getMessages(conversationId);
        setMessages(conversationId, result);
        setHasMore(result.length >= 50);
      } catch (err) {
        console.error('Failed to load messages:', err);
      } finally {
        setLoading(false);
      }
    };

    loadMessages();
  }, [conversationId, messages.length, setMessages]);

  // Load older messages (pagination)
  const loadMore = useCallback(async () => {
    if (loading || !hasMore || messages.length === 0) return;

    setLoading(true);
    try {
      const oldestSeqId = messages[0]?.seqId;
      const older = await api.getMessages(conversationId, oldestSeqId, 50);
      if (older.length === 0) {
        setHasMore(false);
      } else {
        addMessages(conversationId, older);
        setHasMore(older.length >= 50);
      }
    } catch (err) {
      console.error('Failed to load more messages:', err);
    } finally {
      setLoading(false);
    }
  }, [loading, hasMore, messages, conversationId, addMessages]);

  if (!conversation) {
    return (
      <div style={styles.loading}>
        <div style={styles.spinner} />
        <p>Loading conversation...</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <ChatHeader conversation={conversation} />
      <MessageList
        messages={messages}
        conversationId={conversationId}
        loading={loading}
        hasMore={hasMore}
        onLoadMore={loadMore}
      />
      <MessageInput conversationId={conversationId} />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: '#f7f8fa',
  },
  loading: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    color: '#6b7280',
    gap: '12px',
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #e5e7eb',
    borderTop: '3px solid #1976d2',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
  },
};
