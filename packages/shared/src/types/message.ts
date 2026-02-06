export type MessageType = 'text' | 'file' | 'image' | 'system';

export interface IMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  senderAvatar?: string | null;
  seqId: number;
  type: MessageType;
  content: string;
  metadata: IMessageMetadata | null;
  createdAt: string;
  isDeleted: boolean;
}

export interface IMessageMetadata {
  fileName?: string;
  fileSize?: number;
  fileMimeType?: string;
  fileId?: string;
  replyToId?: string;
  replyToContent?: string;
}

export interface ISendMessageDto {
  conversationId: string;
  type: MessageType;
  content: string;
  metadata?: IMessageMetadata;
}

export interface IMessageReadDto {
  conversationId: string;
  seqId: number;
}

export interface ISearchMessagesDto {
  query: string;
  conversationId?: string;
  limit?: number;
  offset?: number;
}

export interface ISearchResult {
  messages: IMessage[];
  total: number;
}
