import { useState, useCallback } from 'react';
import { api } from '../../services/api';
import { ChatMessage } from '../../store/chatStore';
import { Search, X } from 'lucide-react';

interface SearchPanelProps {
  conversationId: string;
  onClose: () => void;
}

export function SearchPanel({ conversationId, onClose }: SearchPanelProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ChatMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleSearch = useCallback(
    async (q: string) => {
      setQuery(q);
      if (q.trim().length < 2) {
        setResults([]);
        setTotal(0);
        return;
      }

      setLoading(true);
      try {
        const data = await api.searchMessages(q.trim(), conversationId);
        setResults(data.messages);
        setTotal(data.total);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    },
    [conversationId],
  );

  const highlightMatch = (text: string, query: string) => {
    if (!query) return text;
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} style={styles.highlight}>
          {part}
        </mark>
      ) : (
        part
      ),
    );
  };

  return (
    <div style={styles.panel}>
      <div style={styles.searchBar}>
        <Search size={16} color="#9ca3af" />
        <input
          type="text"
          placeholder="Search messages..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          style={styles.input}
          autoFocus
        />
        <button style={styles.closeBtn} onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      {loading && <p style={styles.status}>Searching...</p>}

      {!loading && query.length >= 2 && (
        <p style={styles.status}>
          {total} result{total !== 1 ? 's' : ''} found
        </p>
      )}

      <div style={styles.results}>
        {results.map((msg) => (
          <div key={msg.id} style={styles.resultItem}>
            <div style={styles.resultHeader}>
              <span style={styles.resultSender}>{msg.senderName}</span>
              <span style={styles.resultTime}>
                {new Date(msg.createdAt).toLocaleString()}
              </span>
            </div>
            <p style={styles.resultContent}>
              {highlightMatch(msg.content, query)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  panel: {
    background: '#fff',
    borderBottom: '1px solid #e5e7eb',
    maxHeight: '300px',
    display: 'flex',
    flexDirection: 'column',
  },
  searchBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    borderBottom: '1px solid #f3f4f6',
  },
  input: {
    flex: 1,
    border: 'none',
    outline: 'none',
    fontSize: '14px',
    background: 'transparent',
  },
  closeBtn: {
    background: 'none',
    border: 'none',
    color: '#6b7280',
    cursor: 'pointer',
    padding: '4px',
    display: 'flex',
  },
  status: {
    padding: '6px 16px',
    fontSize: '12px',
    color: '#9ca3af',
    margin: 0,
  },
  results: {
    flex: 1,
    overflowY: 'auto',
  },
  resultItem: {
    padding: '8px 16px',
    borderBottom: '1px solid #f9fafb',
    cursor: 'pointer',
  },
  resultHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '2px',
  },
  resultSender: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#374151',
  },
  resultTime: {
    fontSize: '11px',
    color: '#9ca3af',
  },
  resultContent: {
    margin: 0,
    fontSize: '13px',
    color: '#6b7280',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  highlight: {
    background: '#fef08a',
    borderRadius: '2px',
    padding: '0 1px',
  },
};
