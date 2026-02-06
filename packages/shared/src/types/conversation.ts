import { IUserPublic } from './user';
import { IMessage } from './message';

export type ConversationType = 'direct' | 'group';
export type MemberRole = 'admin' | 'member';

export interface IConversation {
  id: string;
  type: ConversationType;
  name: string | null;
  avatarUrl: string | null;
  lastSeqId: number;
  createdAt: string;
  updatedAt: string;
  members?: IConversationMember[];
  lastMessage?: IMessage | null;
  unreadCount?: number;
}

export interface IConversationMember {
  userId: string;
  role: MemberRole;
  lastReadSeqId: number;
  joinedAt: string;
  user?: IUserPublic;
}

export interface ICreateDirectConversationDto {
  targetUserId: string;
}

export interface ICreateGroupConversationDto {
  name: string;
  memberIds: string[];
}

export interface IAddMembersDto {
  memberIds: string[];
}
