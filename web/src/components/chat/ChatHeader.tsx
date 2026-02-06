import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useChatStore, Conversation } from '../../store/chatStore';
import { Avatar } from '../common/Avatar';
import { Search, Users, Phone, MoreVertical } from 'lucide-react';
import { SearchPanel } from './SearchPanel';

// Stable empty array to prevent zustand selector infinite re-render
const EMPTY_TYPING: { userId: string; displayName: string }[] = [];

interface ChatHeaderProps {
  conversation: Conversation;
}

export function ChatHeader({ conversation }: ChatHeaderProps) {
  const [showSearch, setShowSearch] = useState(false);
  const currentUserId = useAuthStore((s) => s.user?.id);
  const onlineUsers = useChatStore((s) => s.onlineUsers);
  const typingUsers = useChatStore((s) => s.typingUsers[conversation.id] ?? EMPTY_TYPING);

  const getDisplayInfo = () => {
    if (conversation.type === 'group') {
      const memberCount = conversation.members?.length || 0;
      const onlineCount = conversation.members?.filter(
        (m) => onlineUsers.has(m.userId),
      ).length || 0;
      return {
        name: conversation.name || 'Group',
        subtitle: `${memberCount} members, ${onlineCount} online`,
        isOnline: false,
      };
    }

    const otherMember = conversation.members?.find(
      (m) => m.userId !== currentUserId,
    );
    const otherUser = otherMember?.user;
    const isOnline = otherUser ? onlineUsers.has(otherUser.id) : false;

    return {
      name: otherUser?.displayName || 'Unknown',
      subtitle: isOnline ? 'Online' : otherUser?.lastSeen
        ? `Last seen ${new Date(otherUser.lastSeen).toLocaleString()}`
        : 'Offline',
      isOnline,
    };
  };

  const info = getDisplayInfo();

  return (
    <>
      <div style={styles.header}>
        <div style={styles.left}>
          <Avatar
            name={info.name}
            url={
              conversation.type === 'direct'
                ? conversation.members?.find((m) => m.userId !== currentUserId)
                    ?.user?.avatarUrl
                : conversation.avatarUrl
            }
            size={40}
            isGroup={conversation.type === 'group'}
          />
          <div style={styles.info}>
            <span style={styles.name}>{info.name}</span>
            <span style={styles.subtitle}>
              {typingUsers.length > 0
                ? `${typingUsers.map((t) => t.displayName).join(', ')} typing...`
                : info.subtitle}
            </span>
          </div>
        </div>

        <div style={styles.actions}>
          <button
            style={styles.actionButton}
            onClick={() => setShowSearch(!showSearch)}
            title="Search messages"
          >
            <Search size={18} />
          </button>
        </div>
      </div>

      {showSearch && (
        <SearchPanel
          conversationId={conversation.id}
          onClose={() => setShowSearch(false)}
        />
      )}
    </>
  );
}

const styles: Record<string, React.CSSProperties> = {
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 20px',
    background: '#fff',
    borderBottom: '1px solid #e5e7eb',
  },
  left: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
  },
  info: {
    display: 'flex',
    flexDirection: 'column' as const,
  },
  name: {
    fontSize: '15px',
    fontWeight: 600,
    color: '#1a1a2e',
  },
  subtitle: {
    fontSize: '12px',
    color: '#22c55e',
  },
  actions: {
    display: 'flex',
    gap: '4px',
  },
  actionButton: {
    width: '36px',
    height: '36px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '8px',
    color: '#6b7280',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
  },
};
