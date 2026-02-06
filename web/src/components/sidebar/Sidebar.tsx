import { useState } from 'react';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';
import { ConversationList } from './ConversationList';
import { NewChatModal } from './NewChatModal';
import { Search, Plus, LogOut, MessageCircle } from 'lucide-react';

interface SidebarProps {
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
}

export function Sidebar({ activeConversationId, onSelectConversation }: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showNewChat, setShowNewChat] = useState(false);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const conversations = useChatStore((s) => s.conversations);

  const filteredConversations = searchQuery
    ? conversations.filter((c) => {
        const searchLower = searchQuery.toLowerCase();
        if (c.name) return c.name.toLowerCase().includes(searchLower);
        const memberNames = c.members
          ?.map((m) => m.user?.displayName || '')
          .join(' ');
        return memberNames?.toLowerCase().includes(searchLower);
      })
    : conversations;

  return (
    <div style={styles.sidebar}>
      {/* Header */}
      <div style={styles.header}>
        <div style={styles.headerLeft}>
          <MessageCircle size={22} color="#1976d2" />
          <span style={styles.headerTitle}>MSG</span>
        </div>
        <div style={styles.headerActions}>
          <button
            style={styles.iconButton}
            onClick={() => setShowNewChat(true)}
            title="New conversation"
          >
            <Plus size={20} />
          </button>
          <button
            style={styles.iconButton}
            onClick={logout}
            title="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* User info */}
      <div style={styles.userInfo}>
        <div style={styles.avatar}>
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt="" style={styles.avatarImg} />
          ) : (
            <span>{user?.displayName?.charAt(0)?.toUpperCase()}</span>
          )}
        </div>
        <div style={styles.userName}>{user?.displayName}</div>
      </div>

      {/* Search */}
      <div style={styles.searchContainer}>
        <Search size={16} color="#9ca3af" style={{ flexShrink: 0 }} />
        <input
          type="text"
          placeholder="Search conversations..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={styles.searchInput}
        />
      </div>

      {/* Conversation list */}
      <ConversationList
        conversations={filteredConversations}
        activeConversationId={activeConversationId}
        onSelectConversation={onSelectConversation}
      />

      {/* New chat modal */}
      {showNewChat && (
        <NewChatModal
          onClose={() => setShowNewChat(false)}
          onCreated={(id) => {
            setShowNewChat(false);
            onSelectConversation(id);
          }}
        />
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  sidebar: {
    width: '360px',
    minWidth: '360px',
    height: '100%',
    background: '#fff',
    borderRight: '1px solid #e5e7eb',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '16px 20px',
    borderBottom: '1px solid #f3f4f6',
  },
  headerLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
  },
  headerTitle: {
    fontSize: '18px',
    fontWeight: 700,
    color: '#1a1a2e',
  },
  headerActions: {
    display: 'flex',
    gap: '4px',
  },
  iconButton: {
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
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '12px 20px',
    borderBottom: '1px solid #f3f4f6',
  },
  avatar: {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    background: '#667eea',
    color: '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '14px',
    fontWeight: 600,
    overflow: 'hidden',
    flexShrink: 0,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    objectFit: 'cover' as const,
  },
  userName: {
    fontSize: '13px',
    fontWeight: 500,
    color: '#374151',
  },
  searchContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    margin: '12px 16px',
    padding: '8px 12px',
    background: '#f7f8fa',
    borderRadius: '10px',
  },
  searchInput: {
    flex: 1,
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: '13px',
    color: '#374151',
  },
};
