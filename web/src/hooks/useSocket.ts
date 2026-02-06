import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';
import { useChatStore, ChatMessage } from '../store/chatStore';
import { api } from '../services/api';

// Shared socket reference accessible across components
let globalSocket: Socket | null = null;
const socketRefObj = { current: null as Socket | null };

export function useSocketRef() {
  return socketRefObj;
}

export function useSocket() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const {
    addMessage,
    confirmMessage,
    setTyping,
    clearTyping,
    setUserOnline,
    setUserOffline,
    updateReadReceipt,
    addMessages,
    conversations,
    messages,
    updateConversation,
  } = useChatStore.getState();

  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    // Don't create duplicate connections
    if (globalSocket?.connected) return;

    const socket = io('/', {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 10000,
    });

    globalSocket = socket;
    socketRefObj.current = socket;

    socket.on('connect', () => {
      console.log('[WS] Connected:', socket.id);

      // Sync messages for all conversations on reconnect
      performSync();
    });

    socket.on('disconnect', (reason) => {
      console.log('[WS] Disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      console.error('[WS] Connection error:', error.message);
    });

    // New message from others
    socket.on('message:new', (data: ChatMessage) => {
      const store = useChatStore.getState();

      // Add message to store
      store.addMessage(data.conversationId, {
        ...data,
        pending: false,
      });

      // Update conversation's last message
      store.updateConversation(data.conversationId, {
        lastSeqId: data.seqId,
        lastMessage: {
          id: data.id,
          content: data.content,
          type: data.type,
          senderId: data.senderId,
          senderName: data.senderName,
          seqId: data.seqId,
          createdAt: data.createdAt,
        },
      });
    });

    // Sent message ACK (optimistic UI confirmation)
    socket.on('message:sent', (data: { tempId: string; message: ChatMessage }) => {
      useChatStore.getState().confirmMessage(data.tempId, data.message);
    });

    // Read receipts
    socket.on(
      'message:read',
      (data: { conversationId: string; userId: string; seqId: number }) => {
        useChatStore.getState().updateReadReceipt(
          data.conversationId,
          data.userId,
          data.seqId,
        );
      },
    );

    // Typing indicators
    socket.on(
      'typing:start',
      (data: { conversationId: string; userId: string; displayName: string }) => {
        useChatStore.getState().setTyping(
          data.conversationId,
          data.userId,
          data.displayName,
        );

        // Auto-clear after 4 seconds
        setTimeout(() => {
          useChatStore.getState().clearTyping(data.conversationId, data.userId);
        }, 4000);
      },
    );

    socket.on(
      'typing:stop',
      (data: { conversationId: string; userId: string }) => {
        useChatStore.getState().clearTyping(data.conversationId, data.userId);
      },
    );

    // Online/offline status
    socket.on('user:online', (data: { userId: string }) => {
      useChatStore.getState().setUserOnline(data.userId);
    });

    socket.on(
      'user:offline',
      (data: { userId: string; lastSeen: string }) => {
        useChatStore.getState().setUserOffline(data.userId);
      },
    );

    // Sync response
    socket.on(
      'sync:response',
      (data: { conversationId: string; messages: ChatMessage[]; latestSeqId: number }) => {
        if (data.messages.length > 0) {
          useChatStore.getState().addMessages(data.conversationId, data.messages);
        }
        useChatStore.getState().updateConversation(data.conversationId, {
          lastSeqId: data.latestSeqId,
        });
      },
    );

    // Error handling
    socket.on('error', (data: { message: string; code?: string }) => {
      console.error('[WS] Error:', data.message, data.code);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      globalSocket = null;
      socketRefObj.current = null;
    };
  }, [isAuthenticated, accessToken]);
}

// Sync messages for all loaded conversations
async function performSync() {
  try {
    const store = useChatStore.getState();
    const { conversations, messages } = store;

    if (conversations.length === 0) return;

    // Build sync requests for conversations that have loaded messages
    const syncRequests = conversations
      .map((conv) => {
        const convMessages = messages[conv.id];
        if (!convMessages || convMessages.length === 0) {
          return { conversationId: conv.id, afterSeqId: 0 };
        }
        const lastSeqId = Math.max(...convMessages.map((m) => m.seqId));
        return { conversationId: conv.id, afterSeqId: lastSeqId };
      })
      .filter((req) => req.afterSeqId >= 0);

    if (syncRequests.length === 0) return;

    const result = await api.bulkSync(syncRequests);

    if (result.conversations) {
      for (const convSync of result.conversations) {
        if (convSync.messages && convSync.messages.length > 0) {
          store.addMessages(convSync.conversationId, convSync.messages);
        }
        if (convSync.latestSeqId) {
          store.updateConversation(convSync.conversationId, {
            lastSeqId: convSync.latestSeqId,
          });
        }
      }
    }

    console.log('[Sync] Completed for', syncRequests.length, 'conversations');
  } catch (err) {
    console.error('[Sync] Failed:', err);
  }
}
