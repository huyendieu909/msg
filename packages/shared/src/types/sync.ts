import { IMessage } from './message';

export interface ISyncRequest {
  conversationId: string;
  afterSeqId: number;
}

export interface ISyncResponse {
  conversationId: string;
  messages: IMessage[];
  latestSeqId: number;
}

export interface IBulkSyncRequest {
  conversations: { conversationId: string; afterSeqId: number }[];
}

export interface IBulkSyncResponse {
  conversations: ISyncResponse[];
}
