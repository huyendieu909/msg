import { useAuthStore } from '../../store/authStore';
import { useChatStore, Conversation } from '../../store/chatStore';
import { Avatar } from '../common/Avatar';
import { StatusBadge } from '../common/StatusBadge';

interface ConversationListProps {
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
}

export function ConversationList({
  conversations,
  activeConversationId,
  onSelectConversation,
}: ConversationListProps) {
  const currentUserId = useAuthStore((s) => s.user?.id);
  const onlineUsers = useChatStore((s) => s.onlineUsers);
  const typingUsers = useChatStore((s) => s.typingUsers);

  const getDisplayInfo = (conv: Conversation) => {
    if (conv.type === 'group') {
      return {
        name: conv.name || 'Group',
        avatarText: (conv.name || 'G').charAt(0).toUpperCase(),
        avatarUrl: conv.avatarUrl,
        isOnline: false,
      };
    }

    // Direct conversation - show the other person
    const otherMember = conv.members?.find((m) => m.userId !== currentUserId);
    const otherUser = otherMember?.user;

    return {
      name: otherUser?.displayName || 'Unknown',
      avatarText: (otherUser?.displayName || '?').charAt(0).toUpperCase(),
      avatarUrl: otherUser?.avatarUrl || null,
      isOnline: otherUser ? onlineUsers.has(otherUser.id) : false,
    };
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } else if (days === 1) {
      return 'Yesterday';
    } else if (days < 7) {
      return date.toLocaleDateString([], { weekday: 'short' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (conversations.length === 0) {
    return (
      <div style={styles.empty}>
        <p style={styles.emptyText}>No conversations yet</p>
        <p style={styles.emptyHint}>Start a new chat to begin messaging</p>
      </div>
    );
  }

  return (
    <div style={styles.list}>
      {conversations.map((conv) => {
        const info = getDisplayInfo(conv);
        const isActive = conv.id === activeConversationId;
        const typing = typingUsers[conv.id] || [];

        return (
          <div
            key={conv.id}
            style={{
              ...styles.item,
              ...(isActive ? styles.itemActive : {}),
            }}
            onClick={() => onSelectConversation(conv.id)}
          >
            <div style={styles.avatarContainer}>
              <Avatar
                name={info.name}
                url={info.avatarUrl}
                size={48}
                isGroup={conv.type === 'group'}
              />
              {info.isOnline && <StatusBadge online />}
            </div>

            <div style={styles.content}>
              <div style={styles.topRow}>
                <span style={styles.name}>{info.name}</span>
                {conv.lastMessage && (
                  <span style={styles.time}>
                    {formatTime(conv.lastMessage.createdAt)}
                  </span>
                )}
              </div>
              <div style={styles.bottomRow}>
                <span style={styles.lastMessage}>
                  {typing.length > 0 ? (
                    <span style={styles.typing}>
                      {typing.map((t) => t.displayName).join(', ')} typing...
                    </span>
                  ) : conv.lastMessage ? (
                    <>
                      {conv.type === 'group' &&
                        conv.lastMessage.senderId !== currentUserId && (
                          <span style={styles.senderName}>
                            {conv.lastMessage.senderName}:{' '}
                          </span>
                        )}
                      {conv.lastMessage.type === 'file'
                        ? '📎 File'
                        : conv.lastMessage.type === 'image'
                          ? '🖼 Photo'
                          : conv.lastMessage.content}
                    </>
                  ) : (
                    'No messages yet'
                  )}
                </span>
                {conv.unreadCount > 0 && (
                  <span style={styles.badge}>{conv.unreadCount}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  list: {
    flex: 1,
    overflowY: 'auto',
  },
  item: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 20px',
    cursor: 'pointer',
    transition: 'background 0.15s',
    borderBottom: '1px solid #f9fafb',
  },
  itemActive: {
    background: '#e3f2fd',
  },
  avatarContainer: {
    position: 'relative' as const,
    flexShrink: 0,
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  topRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '4px',
  },
  name: {
    fontWeight: 600,
    fontSize: '14px',
    color: '#1a1a2e',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  time: {
    fontSize: '11px',
    color: '#9ca3af',
    flexShrink: 0,
    marginLeft: '8px',
  },
  bottomRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lastMessage: {
    fontSize: '13px',
    color: '#6b7280',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    flex: 1,
  },
  senderName: {
    fontWeight: 500,
    color: '#374151',
  },
  typing: {
    color: '#22c55e',
    fontStyle: 'italic',
  },
  badge: {
    background: '#1976d2',
    color: '#fff',
    fontSize: '11px',
    fontWeight: 600,
    borderRadius: '10px',
    padding: '2px 8px',
    minWidth: '20px',
    textAlign: 'center' as const,
    flexShrink: 0,
    marginLeft: '8px',
  },
  empty: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px 20px',
  },
  emptyText: {
    fontSize: '15px',
    fontWeight: 500,
    color: '#6b7280',
    marginBottom: '4px',
  },
  emptyHint: {
    fontSize: '13px',
    color: '#9ca3af',
  },
};
