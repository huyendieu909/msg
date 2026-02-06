export interface IFile {
  id: string;
  messageId: string | null;
  uploaderId: string;
  originalName: string;
  storagePath: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface IFileUploadResponse {
  id: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
}
