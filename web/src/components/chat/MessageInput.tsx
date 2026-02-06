import { useState, useRef, useCallback } from 'react';
import { useChatStore } from '../../store/chatStore';
import { useAuthStore } from '../../store/authStore';
import { useSocketRef } from '../../hooks/useSocket';
import { api } from '../../services/api';
import { Send, Paperclip, Image, Smile } from 'lucide-react';
function generateId(): string {
  return crypto.randomUUID?.() ?? Math.random().toString(36).slice(2) + Date.now().toString(36);
}

interface MessageInputProps {
  conversationId: string;
}

export function MessageInput({ conversationId }: MessageInputProps) {
  const [text, setText] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const addMessage = useChatStore((s) => s.addMessage);
  const user = useAuthStore((s) => s.user);
  const socketRef = useSocketRef();

  const sendMessage = useCallback(
    (type: string, content: string, metadata?: Record<string, unknown>) => {
      if (!socketRef.current || !user) return;

      const tempId = generateId();

      // Optimistic UI update
      addMessage(conversationId, {
        id: tempId,
        conversationId,
        senderId: user.id,
        senderName: user.displayName,
        senderAvatar: user.avatarUrl,
        seqId: Date.now(), // Temp seqId, will be replaced on ACK
        type,
        content,
        metadata: metadata || null,
        createdAt: new Date().toISOString(),
        isDeleted: false,
        tempId,
        pending: true,
      });

      socketRef.current.emit('message:send', {
        conversationId,
        type,
        content,
        metadata,
        tempId,
      });
    },
    [conversationId, user, socketRef, addMessage],
  );

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    sendMessage('text', trimmed);
    setText('');

    // Stop typing indicator
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    socketRef.current?.emit('typing:stop', { conversationId });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value);

    // Typing indicator
    if (socketRef.current) {
      socketRef.current.emit('typing:start', { conversationId });

      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => {
        socketRef.current?.emit('typing:stop', { conversationId });
        typingTimeoutRef.current = null;
      }, 3000);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const result = await api.uploadFile(file);
      const isImage = file.type.startsWith('image/');

      sendMessage(isImage ? 'image' : 'file', file.name, {
        fileId: result.id,
        fileName: result.originalName,
        fileMimeType: result.mimeType,
        fileSize: result.size,
      });
    } catch (err) {
      console.error('Failed to upload file:', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div style={styles.container}>
      <input
        ref={fileInputRef}
        type="file"
        style={{ display: 'none' }}
        onChange={handleFileUpload}
        accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
      />

      <div style={styles.inputRow}>
        <button
          style={styles.attachButton}
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title="Attach file"
        >
          <Paperclip size={20} />
        </button>

        <textarea
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={uploading ? 'Uploading file...' : 'Type a message...'}
          style={styles.textarea}
          rows={1}
          disabled={uploading}
        />

        <button
          style={{
            ...styles.sendButton,
            opacity: text.trim() ? 1 : 0.4,
          }}
          onClick={handleSend}
          disabled={!text.trim() || uploading}
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    padding: '12px 20px',
    background: '#fff',
    borderTop: '1px solid #e5e7eb',
  },
  inputRow: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: '8px',
    background: '#f7f8fa',
    borderRadius: '24px',
    padding: '6px 6px 6px 12px',
  },
  attachButton: {
    width: '36px',
    height: '36px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    color: '#6b7280',
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    flexShrink: 0,
  },
  textarea: {
    flex: 1,
    border: 'none',
    background: 'transparent',
    outline: 'none',
    fontSize: '14px',
    lineHeight: '1.5',
    resize: 'none' as const,
    maxHeight: '120px',
    minHeight: '36px',
    padding: '6px 0',
    color: '#1a1a2e',
  },
  sendButton: {
    width: '36px',
    height: '36px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '50%',
    background: '#1976d2',
    color: '#fff',
    border: 'none',
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'opacity 0.2s',
  },
};
