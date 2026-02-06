import { useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useChatStore, ChatMessage } from '../../store/chatStore';
import { MessageBubble } from './MessageBubble';
import { useSocketRef } from '../../hooks/useSocket';

// Stable empty arrays to prevent zustand selector infinite re-render
const EMPTY_TYPING: { userId: string; displayName: string }[] = [];

interface MessageListProps {
  messages: ChatMessage[];
  conversationId: string;
  loading: boolean;
  hasMore: boolean;
  onLoadMore: () => void;
}

export function MessageList({
  messages,
  conversationId,
  loading,
  hasMore,
  onLoadMore,
}: MessageListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const currentUserId = useAuthStore((s) => s.user?.id);
  const typingUsers = useChatStore(
    (s) => s.typingUsers[conversationId] ?? EMPTY_TYPING,
  );
  const socketRef = useSocketRef();

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length]);

  // Mark messages as read when viewing
  useEffect(() => {
    if (messages.length === 0 || !currentUserId) return;

    const lastMessage = messages[messages.length - 1];
    if (lastMessage && lastMessage.senderId !== currentUserId) {
      socketRef.current?.emit('message:read', {
        conversationId,
        seqId: lastMessage.seqId,
      });
    }
  }, [messages, conversationId, currentUserId, socketRef]);

  // Scroll handler for loading older messages
  const handleScroll = useCallback(() => {
    if (!containerRef.current) return;
    if (containerRef.current.scrollTop < 100 && hasMore && !loading) {
      onLoadMore();
    }
  }, [hasMore, loading, onLoadMore]);

  // Group messages by date
  const groupedMessages = messages.reduce<
    { date: string; messages: ChatMessage[] }[]
  >((groups, message) => {
    const date = new Date(message.createdAt).toLocaleDateString();
    const lastGroup = groups[groups.length - 1];

    if (lastGroup && lastGroup.date === date) {
      lastGroup.messages.push(message);
    } else {
      groups.push({ date, messages: [message] });
    }

    return groups;
  }, []);

  return (
    <div
      ref={containerRef}
      style={styles.container}
      onScroll={handleScroll}
    >
      {loading && (
        <div style={styles.loadingMore}>Loading older messages...</div>
      )}

      {!hasMore && messages.length > 0 && (
        <div style={styles.beginning}>Beginning of conversation</div>
      )}

      {!loading && messages.length === 0 && (
        <div style={styles.emptyState}>
          <div style={styles.emptyIcon}>👋</div>
          <p style={styles.emptyTitle}>No messages yet</p>
          <p style={styles.emptyHint}>
            Send a message to start the conversation!
          </p>
        </div>
      )}

      {groupedMessages.map((group) => (
        <div key={group.date}>
          <div style={styles.dateLabel}>
            <span style={styles.dateLabelText}>{group.date}</span>
          </div>
          {group.messages.map((message, index) => {
            const prevMessage = index > 0 ? group.messages[index - 1] : null;
            const showSender =
              !prevMessage || prevMessage.senderId !== message.senderId;

            return (
              <MessageBubble
                key={message.id || message.tempId}
                message={message}
                isOwn={message.senderId === currentUserId}
                showSender={showSender}
              />
            );
          })}
        </div>
      ))}

      {/* Typing indicator */}
      {typingUsers.length > 0 && (
        <div style={styles.typingIndicator}>
          <div style={styles.typingDots}>
            <span style={styles.dot} />
            <span style={{ ...styles.dot, animationDelay: '0.2s' }} />
            <span style={{ ...styles.dot, animationDelay: '0.4s' }} />
          </div>
          <span style={styles.typingText}>
            {typingUsers.map((t) => t.displayName).join(', ')} typing...
          </span>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    flex: 1,
    overflowY: 'auto',
    padding: '16px 20px',
    display: 'flex',
    flexDirection: 'column',
  },
  loadingMore: {
    textAlign: 'center' as const,
    padding: '12px',
    color: '#9ca3af',
    fontSize: '13px',
  },
  beginning: {
    textAlign: 'center' as const,
    padding: '12px',
    color: '#9ca3af',
    fontSize: '12px',
    fontStyle: 'italic',
  },
  dateLabel: {
    display: 'flex',
    justifyContent: 'center',
    margin: '16px 0 12px',
  },
  dateLabelText: {
    padding: '4px 12px',
    background: 'rgba(0,0,0,0.06)',
    borderRadius: '12px',
    fontSize: '11px',
    color: '#6b7280',
    fontWeight: 500,
  },
  typingIndicator: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
  },
  typingDots: {
    display: 'flex',
    gap: '3px',
  },
  dot: {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    background: '#9ca3af',
    animation: 'bounce 1.4s infinite both',
  },
  typingText: {
    fontSize: '12px',
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  emptyState: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
  },
  emptyIcon: {
    fontSize: '48px',
    marginBottom: '12px',
  },
  emptyTitle: {
    fontSize: '16px',
    fontWeight: 600,
    color: '#374151',
    marginBottom: '4px',
  },
  emptyHint: {
    fontSize: '13px',
    color: '#9ca3af',
    textAlign: 'center' as const,
  },
};
