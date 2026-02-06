import { ChatMessage } from '../../store/chatStore';
import { Avatar } from '../common/Avatar';
import { FilePreview } from '../common/FilePreview';

interface MessageBubbleProps {
  message: ChatMessage;
  isOwn: boolean;
  showSender: boolean;
}

export function MessageBubble({ message, isOwn, showSender }: MessageBubbleProps) {
  if (message.isDeleted) {
    return (
      <div
        style={{
          ...styles.wrapper,
          justifyContent: isOwn ? 'flex-end' : 'flex-start',
        }}
      >
        <div style={styles.deletedMessage}>This message was deleted</div>
      </div>
    );
  }

  if (message.type === 'system') {
    return (
      <div style={styles.systemMessage}>
        <span style={styles.systemText}>{message.content}</span>
      </div>
    );
  }

  const formatTime = (dateStr: string) => {
    return new Date(dateStr).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div
      style={{
        ...styles.wrapper,
        justifyContent: isOwn ? 'flex-end' : 'flex-start',
        marginTop: showSender ? '8px' : '2px',
      }}
    >
      {!isOwn && showSender && (
        <div style={styles.avatarCol}>
          <Avatar
            name={message.senderName || 'Unknown'}
            url={message.senderAvatar}
            size={32}
          />
        </div>
      )}

      {!isOwn && !showSender && <div style={styles.avatarSpacer} />}

      <div
        style={{
          ...styles.bubbleContainer,
          alignItems: isOwn ? 'flex-end' : 'flex-start',
        }}
      >
        {!isOwn && showSender && (
          <span style={styles.senderName}>
            {message.senderName || 'Unknown'}
          </span>
        )}

        <div
          style={{
            ...styles.bubble,
            background: isOwn ? '#dcf8c6' : '#ffffff',
            borderTopLeftRadius: !isOwn && !showSender ? '6px' : '16px',
            borderTopRightRadius: isOwn && !showSender ? '6px' : '16px',
          }}
        >
          {(message.type === 'file' || message.type === 'image') &&
          message.metadata?.fileId ? (
            <FilePreview
              fileId={message.metadata.fileId as string}
              fileName={message.metadata.fileName as string}
              mimeType={message.metadata.fileMimeType as string}
              fileSize={message.metadata.fileSize as number}
              isImage={message.type === 'image'}
            />
          ) : (
            <p style={styles.content}>{message.content}</p>
          )}

          <div style={styles.meta}>
            <span style={styles.time}>{formatTime(message.createdAt)}</span>
            {message.pending && (
              <span style={styles.pending}>sending...</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  wrapper: {
    display: 'flex',
    gap: '8px',
    padding: '1px 0',
  },
  avatarCol: {
    flexShrink: 0,
    alignSelf: 'flex-end',
  },
  avatarSpacer: {
    width: '32px',
    flexShrink: 0,
  },
  bubbleContainer: {
    display: 'flex',
    flexDirection: 'column',
    maxWidth: '65%',
  },
  senderName: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#667eea',
    marginBottom: '2px',
    marginLeft: '8px',
  },
  bubble: {
    padding: '8px 12px',
    borderRadius: '16px',
    boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
    position: 'relative' as const,
    maxWidth: '100%',
    wordWrap: 'break-word' as const,
  },
  content: {
    margin: 0,
    fontSize: '14px',
    lineHeight: '1.5',
    color: '#1a1a2e',
    whiteSpace: 'pre-wrap' as const,
  },
  meta: {
    display: 'flex',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: '6px',
    marginTop: '2px',
  },
  time: {
    fontSize: '10px',
    color: '#9ca3af',
  },
  pending: {
    fontSize: '10px',
    color: '#f59e0b',
    fontStyle: 'italic',
  },
  deletedMessage: {
    padding: '6px 12px',
    borderRadius: '12px',
    background: 'rgba(0,0,0,0.04)',
    fontSize: '13px',
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  systemMessage: {
    display: 'flex',
    justifyContent: 'center',
    padding: '4px 0',
  },
  systemText: {
    fontSize: '12px',
    color: '#9ca3af',
    background: 'rgba(0,0,0,0.04)',
    padding: '2px 12px',
    borderRadius: '8px',
  },
};
