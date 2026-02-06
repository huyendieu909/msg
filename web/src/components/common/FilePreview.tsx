import { api } from '../../services/api';
import { FileText, Download } from 'lucide-react';

interface FilePreviewProps {
  fileId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  isImage: boolean;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function FilePreview({
  fileId,
  fileName,
  mimeType,
  fileSize,
  isImage,
}: FilePreviewProps) {
  const fileUrl = api.getFileUrl(fileId);

  if (isImage) {
    return (
      <div style={styles.imageContainer}>
        <img
          src={fileUrl}
          alt={fileName}
          style={styles.image}
          loading="lazy"
          onClick={() => window.open(fileUrl, '_blank')}
        />
      </div>
    );
  }

  return (
    <a
      href={fileUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={styles.fileLink}
    >
      <div style={styles.fileContainer}>
        <div style={styles.fileIcon}>
          <FileText size={24} color="#1976d2" />
        </div>
        <div style={styles.fileInfo}>
          <span style={styles.fileName}>{fileName}</span>
          <span style={styles.fileMeta}>
            {formatFileSize(fileSize)} &middot; {mimeType.split('/').pop()?.toUpperCase()}
          </span>
        </div>
        <Download size={18} color="#6b7280" />
      </div>
    </a>
  );
}

const styles: Record<string, React.CSSProperties> = {
  imageContainer: {
    borderRadius: '8px',
    overflow: 'hidden',
    cursor: 'pointer',
    maxWidth: '300px',
  },
  image: {
    width: '100%',
    height: 'auto',
    display: 'block',
    borderRadius: '8px',
  },
  fileLink: {
    textDecoration: 'none',
    display: 'block',
  },
  fileContainer: {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    padding: '10px 12px',
    background: 'rgba(0,0,0,0.04)',
    borderRadius: '10px',
    minWidth: '200px',
  },
  fileIcon: {
    width: '40px',
    height: '40px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: '8px',
    background: '#e3f2fd',
    flexShrink: 0,
  },
  fileInfo: {
    flex: 1,
    minWidth: 0,
  },
  fileName: {
    display: 'block',
    fontSize: '13px',
    fontWeight: 500,
    color: '#1a1a2e',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  fileMeta: {
    fontSize: '11px',
    color: '#9ca3af',
  },
};
