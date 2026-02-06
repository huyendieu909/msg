import { useState, useCallback } from 'react';
import { api } from '../../services/api';
import { useChatStore } from '../../store/chatStore';
import { Avatar } from '../common/Avatar';
import { X, Search, Users, UserPlus } from 'lucide-react';

interface NewChatModalProps {
  onClose: () => void;
  onCreated: (conversationId: string) => void;
}

interface SearchUser {
  id: string;
  email: string;
  displayName: string;
  avatarUrl: string | null;
  isOnline: boolean;
}

export function NewChatModal({ onClose, onCreated }: NewChatModalProps) {
  const [mode, setMode] = useState<'direct' | 'group'>('direct');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchUser[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<SearchUser[]>([]);
  const [groupName, setGroupName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addConversation = useChatStore((s) => s.addConversation);

  const handleSearch = useCallback(
    async (query: string) => {
      setSearchQuery(query);
      if (query.trim().length < 1) {
        setSearchResults([]);
        return;
      }

      try {
        const results = await api.searchUsers(query.trim());
        setSearchResults(results);
      } catch (err) {
        console.error('Search error:', err);
      }
    },
    [],
  );

  const handleCreateDirect = async (user: SearchUser) => {
    if (loading) return;
    setLoading(true);
    try {
      const conversation = await api.createDirectConversation(user.id);
      if (!conversation || !conversation.id) {
        console.error('Invalid conversation response:', conversation);
        setError('Failed to create conversation. Please try again.');
        return;
      }
      const conversations = await api.getConversations();
      useChatStore.getState().setConversations(conversations);
      onCreated(conversation.id);
    } catch (err: any) {
      console.error('Failed to create conversation:', err);
      setError(err?.message || 'Failed to create conversation');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || selectedUsers.length === 0) return;
    if (loading) return;

    setLoading(true);
    try {
      const conversation = await api.createGroupConversation(
        groupName.trim(),
        selectedUsers.map((u) => u.id),
      );
      if (!conversation || !conversation.id) {
        console.error('Invalid group response:', conversation);
        setError('Failed to create group. Please try again.');
        return;
      }
      const conversations = await api.getConversations();
      useChatStore.getState().setConversations(conversations);
      onCreated(conversation.id);
    } catch (err: any) {
      console.error('Failed to create group:', err);
      setError(err?.message || 'Failed to create group');
    } finally {
      setLoading(false);
    }
  };

  const toggleUser = (user: SearchUser) => {
    setSelectedUsers((prev) => {
      if (prev.some((u) => u.id === user.id)) {
        return prev.filter((u) => u.id !== user.id);
      }
      return [...prev, user];
    });
  };

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.modalHeader}>
          <h3 style={styles.modalTitle}>New Conversation</h3>
          <button style={styles.closeButton} onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Mode tabs */}
        <div style={styles.tabs}>
          <button
            style={{
              ...styles.tab,
              ...(mode === 'direct' ? styles.tabActive : {}),
            }}
            onClick={() => setMode('direct')}
          >
            <UserPlus size={16} />
            Direct
          </button>
          <button
            style={{
              ...styles.tab,
              ...(mode === 'group' ? styles.tabActive : {}),
            }}
            onClick={() => setMode('group')}
          >
            <Users size={16} />
            Group
          </button>
        </div>

        {/* Group name input */}
        {mode === 'group' && (
          <div style={styles.groupNameContainer}>
            <input
              type="text"
              placeholder="Group name..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              style={styles.groupNameInput}
            />
          </div>
        )}

        {/* Selected users chips (group mode) */}
        {mode === 'group' && selectedUsers.length > 0 && (
          <div style={styles.selectedChips}>
            {selectedUsers.map((u) => (
              <span key={u.id} style={styles.chip}>
                {u.displayName}
                <button
                  style={styles.chipRemove}
                  onClick={() => toggleUser(u)}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Search */}
        <div style={styles.searchContainer}>
          <Search size={16} color="#9ca3af" />
          <input
            type="text"
            placeholder="Search users by name or email..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            style={styles.searchInput}
            autoFocus
          />
        </div>

        {/* Error message */}
        {error && (
          <div style={styles.errorMsg}>
            {error}
            <button style={styles.errorDismiss} onClick={() => setError(null)}>×</button>
          </div>
        )}

        {/* Results */}
        <div style={styles.results}>
          {searchResults.map((user) => {
            const isSelected = selectedUsers.some((u) => u.id === user.id);
            return (
              <div
                key={user.id}
                style={{
                  ...styles.userItem,
                  ...(isSelected ? styles.userItemSelected : {}),
                }}
                onClick={() =>
                  mode === 'direct' ? handleCreateDirect(user) : toggleUser(user)
                }
              >
                <Avatar
                  name={user.displayName}
                  url={user.avatarUrl}
                  size={40}
                />
                <div style={styles.userInfo}>
                  <span style={styles.userDisplayName}>{user.displayName}</span>
                  <span style={styles.userEmail}>{user.email}</span>
                </div>
                {user.isOnline && <span style={styles.onlineDot} />}
                {mode === 'group' && isSelected && (
                  <span style={styles.checkMark}>✓</span>
                )}
              </div>
            );
          })}
          {searchQuery && searchResults.length === 0 && (
            <p style={styles.noResults}>No users found</p>
          )}
        </div>

        {/* Create group button */}
        {mode === 'group' && (
          <div style={styles.footer}>
            <button
              style={{
                ...styles.createButton,
                opacity:
                  !groupName.trim() || selectedUsers.length === 0 ? 0.5 : 1,
              }}
              onClick={handleCreateGroup}
              disabled={
                loading || !groupName.trim() || selectedUsers.length === 0
              }
            >
              {loading ? 'Creating...' : `Create Group (${selectedUsers.length} members)`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  modal: {
    background: '#fff',
    borderRadius: '16px',
    width: '420px',
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 20px 60px rgba(0, 0, 0, 0.2)',
  },
  modalHeader: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '20px 24px 16px',
  },
  modalTitle: {
    fontSize: '18px',
    fontWeight: 600,
    color: '#1a1a2e',
    margin: 0,
  },
  closeButton: {
    width: '32px',
    height: '32px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '8px',
    color: '#6b7280',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
  },
  tabs: {
    display: 'flex',
    gap: '4px',
    padding: '0 24px 16px',
  },
  tab: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    padding: '8px',
    borderRadius: '8px',
    border: '1px solid #e5e7eb',
    background: '#fff',
    color: '#6b7280',
    fontSize: '13px',
    fontWeight: 500,
    cursor: 'pointer',
  },
  tabActive: {
    background: '#e3f2fd',
    borderColor: '#1976d2',
    color: '#1976d2',
  },
  groupNameContainer: {
    padding: '0 24px 12px',
  },
  groupNameInput: {
    width: '100%',
    padding: '10px 14px',
    border: '1px solid #e5e7eb',
    borderRadius: '10px',
    fontSize: '14px',
    outline: 'none',
  },
  selectedChips: {
    display: 'flex',
    flexWrap: 'wrap' as const,
    gap: '6px',
    padding: '0 24px 12px',
  },
  chip: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    padding: '4px 10px',
    background: '#e3f2fd',
    color: '#1976d2',
    borderRadius: '16px',
    fontSize: '12px',
    fontWeight: 500,
  },
  chipRemove: {
    background: 'none',
    border: 'none',
    color: '#1976d2',
    cursor: 'pointer',
    padding: '0',
    display: 'flex',
  },
  searchContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    margin: '0 24px 12px',
    padding: '10px 14px',
    background: '#f7f8fa',
    borderRadius: '10px',
  },
  searchInput: {
    flex: 1,
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: '14px',
  },
  results: {
    flex: 1,
    overflowY: 'auto',
    maxHeight: '300px',
  },
  userItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '10px 24px',
    cursor: 'pointer',
    transition: 'background 0.1s',
  },
  userItemSelected: {
    background: '#f0f7ff',
  },
  userInfo: {
    flex: 1,
    minWidth: 0,
  },
  userDisplayName: {
    display: 'block',
    fontWeight: 500,
    fontSize: '14px',
    color: '#1a1a2e',
  },
  userEmail: {
    display: 'block',
    fontSize: '12px',
    color: '#9ca3af',
  },
  onlineDot: {
    width: '8px',
    height: '8px',
    borderRadius: '50%',
    background: '#22c55e',
    flexShrink: 0,
  },
  checkMark: {
    color: '#1976d2',
    fontWeight: 700,
    fontSize: '16px',
  },
  noResults: {
    textAlign: 'center' as const,
    padding: '24px',
    color: '#9ca3af',
    fontSize: '14px',
  },
  errorMsg: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    margin: '0 24px 12px',
    padding: '10px 14px',
    background: '#fef2f2',
    color: '#dc2626',
    borderRadius: '8px',
    fontSize: '13px',
  },
  errorDismiss: {
    background: 'none',
    border: 'none',
    color: '#dc2626',
    fontSize: '18px',
    cursor: 'pointer',
    padding: '0 0 0 8px',
  },
  footer: {
    padding: '16px 24px',
    borderTop: '1px solid #f3f4f6',
  },
  createButton: {
    width: '100%',
    padding: '12px',
    background: '#1976d2',
    color: '#fff',
    border: 'none',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: 600,
    cursor: 'pointer',
  },
};
