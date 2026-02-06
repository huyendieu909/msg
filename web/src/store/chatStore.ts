import { create } from 'zustand';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName?: string;
  senderAvatar?: string | null;
  seqId: number;
  type: string;
  content: string;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  isDeleted: boolean;
  tempId?: string;
  pending?: boolean;
}

export interface ConversationMember {
  userId: string;
  role: string;
  lastReadSeqId: number;
  joinedAt: string;
  user?: {
    id: string;
    email: string;
    displayName: string;
    avatarUrl: string | null;
    isOnline: boolean;
    lastSeen: string | null;
  };
}

export interface Conversation {
  id: string;
  type: 'direct' | 'group';
  name: string | null;
  avatarUrl: string | null;
  lastSeqId: number;
  createdAt: string;
  updatedAt: string;
  members: ConversationMember[];
  lastMessage?: {
    id: string;
    content: string;
    type: string;
    senderId: string;
    senderName?: string;
    seqId: number;
    createdAt: string;
  } | null;
  unreadCount: number;
  myMembership?: {
    role: string;
    lastReadSeqId: number;
  };
}

interface TypingUser {
  userId: string;
  displayName: string;
}

interface ChatState {
  conversations: Conversation[];
  activeConversationId: string | null;
  messages: Record<string, ChatMessage[]>; // conversationId -> messages
  typingUsers: Record<string, TypingUser[]>; // conversationId -> typing users
  onlineUsers: Set<string>;
  readReceipts: Record<string, Record<string, number>>; // convId -> userId -> seqId

  setConversations: (conversations: Conversation[]) => void;
  addConversation: (conversation: Conversation) => void;
  updateConversation: (id: string, update: Partial<Conversation>) => void;
  setActiveConversation: (id: string | null) => void;

  setMessages: (conversationId: string, messages: ChatMessage[]) => void;
  addMessage: (conversationId: string, message: ChatMessage) => void;
  addMessages: (conversationId: string, messages: ChatMessage[]) => void;
  confirmMessage: (tempId: string, message: ChatMessage) => void;

  setTyping: (conversationId: string, userId: string, displayName: string) => void;
  clearTyping: (conversationId: string, userId: string) => void;

  setUserOnline: (userId: string) => void;
  setUserOffline: (userId: string) => void;
  setOnlineUsers: (userIds: string[]) => void;

  updateReadReceipt: (conversationId: string, userId: string, seqId: number) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: {},
  typingUsers: {},
  onlineUsers: new Set(),
  readReceipts: {},

  setConversations: (conversations) => set({ conversations }),

  addConversation: (conversation) =>
    set((state) => ({
      conversations: [conversation, ...state.conversations.filter((c) => c.id !== conversation.id)],
    })),

  updateConversation: (id, update) =>
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === id ? { ...c, ...update } : c,
      ),
    })),

  setActiveConversation: (id) => set({ activeConversationId: id }),

  setMessages: (conversationId, messages) =>
    set((state) => ({
      messages: { ...state.messages, [conversationId]: messages },
    })),

  addMessage: (conversationId, message) =>
    set((state) => {
      const existing = state.messages[conversationId] || [];
      // Avoid duplicates
      if (existing.some((m) => m.id === message.id)) {
        return state;
      }
      // Remove pending message with same tempId
      const filtered = message.tempId
        ? existing.filter((m) => m.tempId !== message.tempId)
        : existing;

      return {
        messages: {
          ...state.messages,
          [conversationId]: [...filtered, message],
        },
      };
    }),

  addMessages: (conversationId, newMessages) =>
    set((state) => {
      const existing = state.messages[conversationId] || [];
      const existingIds = new Set(existing.map((m) => m.id));
      const uniqueNew = newMessages.filter((m) => !existingIds.has(m.id));
      const merged = [...existing, ...uniqueNew].sort(
        (a, b) => a.seqId - b.seqId,
      );
      return {
        messages: { ...state.messages, [conversationId]: merged },
      };
    }),

  confirmMessage: (tempId, message) =>
    set((state) => {
      const convMessages = state.messages[message.conversationId] || [];
      const updated = convMessages.map((m) =>
        m.tempId === tempId ? { ...message, pending: false } : m,
      );
      return {
        messages: { ...state.messages, [message.conversationId]: updated },
      };
    }),

  setTyping: (conversationId, userId, displayName) =>
    set((state) => {
      const current = state.typingUsers[conversationId] || [];
      if (current.some((t) => t.userId === userId)) return state;
      return {
        typingUsers: {
          ...state.typingUsers,
          [conversationId]: [...current, { userId, displayName }],
        },
      };
    }),

  clearTyping: (conversationId, userId) =>
    set((state) => {
      const current = state.typingUsers[conversationId] || [];
      return {
        typingUsers: {
          ...state.typingUsers,
          [conversationId]: current.filter((t) => t.userId !== userId),
        },
      };
    }),

  setUserOnline: (userId) =>
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.add(userId);
      return { onlineUsers: newSet };
    }),

  setUserOffline: (userId) =>
    set((state) => {
      const newSet = new Set(state.onlineUsers);
      newSet.delete(userId);
      return { onlineUsers: newSet };
    }),

  setOnlineUsers: (userIds) => set({ onlineUsers: new Set(userIds) }),

  updateReadReceipt: (conversationId, userId, seqId) =>
    set((state) => ({
      readReceipts: {
        ...state.readReceipts,
        [conversationId]: {
          ...(state.readReceipts[conversationId] || {}),
          [userId]: seqId,
        },
      },
    })),
}));
