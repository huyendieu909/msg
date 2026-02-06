import { IMessage, IMessageReadDto } from './message';
import { IUserPublic } from './user';
import { ISyncRequest, ISyncResponse } from './sync';

// Client -> Server events
export interface IClientToServerEvents {
  'message:send': (data: {
    conversationId: string;
    type: string;
    content: string;
    metadata?: Record<string, unknown>;
    tempId?: string;
  }) => void;
  'message:read': (data: IMessageReadDto) => void;
  'typing:start': (data: { conversationId: string }) => void;
  'typing:stop': (data: { conversationId: string }) => void;
  'sync:request': (data: ISyncRequest) => void;
  'conversation:join': (data: { conversationId: string }) => void;
}

// Server -> Client events
export interface IServerToClientEvents {
  'message:new': (data: IMessage) => void;
  'message:read': (data: {
    conversationId: string;
    userId: string;
    seqId: number;
  }) => void;
  'message:sent': (data: { tempId: string; message: IMessage }) => void;
  'typing:start': (data: {
    conversationId: string;
    userId: string;
    displayName: string;
  }) => void;
  'typing:stop': (data: {
    conversationId: string;
    userId: string;
  }) => void;
  'user:online': (data: { userId: string }) => void;
  'user:offline': (data: { userId: string; lastSeen: string }) => void;
  'sync:response': (data: ISyncResponse) => void;
  'error': (data: { message: string; code?: string }) => void;
}
