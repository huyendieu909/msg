import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { UsersService } from '../users/users.service';
import { ConversationsService } from '../conversations/conversations.service';
import { MessagesService } from '../messages/messages.service';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userEmail?: string;
  userDisplayName?: string;
}

@WebSocketGateway({
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
  namespace: '/',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  // Map userId -> Set of socketIds (multi-device support)
  private userSockets = new Map<string, Set<string>>();

  constructor(
    private readonly jwtService: JwtService,
    private readonly usersService: UsersService,
    private readonly conversationsService: ConversationsService,
    private readonly messagesService: MessagesService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        client.handshake.auth?.token ||
        client.handshake.headers?.authorization?.split(' ')[1];

      if (!token) {
        this.logger.warn(`Client ${client.id} connected without token`);
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token);
      const user = await this.usersService.findById(payload.sub);

      if (!user) {
        client.disconnect();
        return;
      }

      // Attach user info to socket
      client.userId = user.id;
      client.userEmail = user.email;
      client.userDisplayName = user.displayName;

      // Track socket for multi-device
      if (!this.userSockets.has(user.id)) {
        this.userSockets.set(user.id, new Set());
      }
      this.userSockets.get(user.id)!.add(client.id);

      // Set user online
      await this.usersService.setOnline(user.id);

      // Join all conversation rooms
      const conversations = await this.conversationsService.getUserConversations(user.id);
      for (const conv of conversations) {
        client.join(`conversation:${conv.id}`);
      }

      // Join personal room for direct events
      client.join(`user:${user.id}`);

      // Broadcast online status to all connected users
      this.server.emit('user:online', { userId: user.id });

      this.logger.log(`User ${user.displayName} (${user.id}) connected - socket: ${client.id}`);
    } catch (error) {
      this.logger.error(`Connection error: ${error}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    if (!client.userId) return;

    const userId = client.userId;

    // Remove this socket from tracking
    const sockets = this.userSockets.get(userId);
    if (sockets) {
      sockets.delete(client.id);

      // Only set offline if no more connected sockets for this user
      if (sockets.size === 0) {
        this.userSockets.delete(userId);
        await this.usersService.setOffline(userId);

        this.server.emit('user:offline', {
          userId,
          lastSeen: new Date().toISOString(),
        });

        this.logger.log(`User ${userId} fully disconnected (all devices)`);
      } else {
        this.logger.log(
          `User ${userId} disconnected socket ${client.id}, ${sockets.size} remaining`,
        );
      }
    }
  }

  @SubscribeMessage('message:send')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody()
    data: {
      conversationId: string;
      type: string;
      content: string;
      metadata?: Record<string, unknown>;
      tempId?: string;
    },
  ) {
    if (!client.userId) return;

    try {
      const message = await this.messagesService.sendMessage(
        data.conversationId,
        client.userId,
        data.type,
        data.content,
        data.metadata,
      );

      const messagePayload = {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        senderName: message.sender?.displayName,
        senderAvatar: message.sender?.avatarUrl,
        seqId: Number(message.seqId),
        type: message.type,
        content: message.content,
        metadata: message.metadata,
        createdAt: message.createdAt.toISOString(),
        isDeleted: false,
      };

      // Send ACK to sender with tempId mapping
      if (data.tempId) {
        client.emit('message:sent', {
          tempId: data.tempId,
          message: messagePayload,
        });
      }

      // Broadcast to all members in the conversation room (including sender's other devices)
      this.server
        .to(`conversation:${data.conversationId}`)
        .emit('message:new', messagePayload);
    } catch (error: any) {
      client.emit('error', {
        message: error.message || 'Failed to send message',
        code: 'SEND_FAILED',
      });
    }
  }

  @SubscribeMessage('message:read')
  async handleMessageRead(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string; seqId: number },
  ) {
    if (!client.userId) return;

    try {
      await this.conversationsService.updateLastReadSeqId(
        data.conversationId,
        client.userId,
        data.seqId,
      );

      // Broadcast read receipt to conversation members
      this.server
        .to(`conversation:${data.conversationId}`)
        .emit('message:read', {
          conversationId: data.conversationId,
          userId: client.userId,
          seqId: data.seqId,
        });
    } catch (error: any) {
      this.logger.error(`Read receipt error: ${error.message}`);
    }
  }

  @SubscribeMessage('typing:start')
  async handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string },
  ) {
    if (!client.userId) return;

    client.to(`conversation:${data.conversationId}`).emit('typing:start', {
      conversationId: data.conversationId,
      userId: client.userId,
      displayName: client.userDisplayName || 'Unknown',
    });
  }

  @SubscribeMessage('typing:stop')
  async handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string },
  ) {
    if (!client.userId) return;

    client.to(`conversation:${data.conversationId}`).emit('typing:stop', {
      conversationId: data.conversationId,
      userId: client.userId,
    });
  }

  @SubscribeMessage('conversation:join')
  async handleJoinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string },
  ) {
    if (!client.userId) return;

    const isMember = await this.conversationsService.isMember(
      data.conversationId,
      client.userId,
    );

    if (isMember) {
      client.join(`conversation:${data.conversationId}`);
    }
  }

  @SubscribeMessage('sync:request')
  async handleSyncRequest(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { conversationId: string; afterSeqId: number },
  ) {
    if (!client.userId) return;

    try {
      const messages = await this.messagesService.getMessagesAfterSeqId(
        data.conversationId,
        data.afterSeqId,
      );

      const conversation = await this.conversationsService.findById(
        data.conversationId,
      );

      client.emit('sync:response', {
        conversationId: data.conversationId,
        messages: messages.map((m) => ({
          id: m.id,
          conversationId: m.conversationId,
          senderId: m.senderId,
          senderName: m.sender?.displayName,
          senderAvatar: m.sender?.avatarUrl,
          seqId: Number(m.seqId),
          type: m.type,
          content: m.isDeleted ? '' : m.content,
          metadata: m.metadata,
          createdAt: m.createdAt.toISOString(),
          isDeleted: m.isDeleted,
        })),
        latestSeqId: conversation ? Number(conversation.lastSeqId) : 0,
      });
    } catch (error: any) {
      client.emit('error', {
        message: error.message || 'Sync failed',
        code: 'SYNC_FAILED',
      });
    }
  }

  // Helper: emit to a specific user across all their devices
  emitToUser(userId: string, event: string, data: any) {
    this.server.to(`user:${userId}`).emit(event, data);
  }
}
