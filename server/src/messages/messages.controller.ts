import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get('conversation/:conversationId')
  async getMessages(
    @Param('conversationId') conversationId: string,
    @CurrentUser() user: User,
    @Query('before') before?: string,
    @Query('limit') limit?: string,
  ) {
    const messages = await this.messagesService.getMessages(
      conversationId,
      user.id,
      {
        before: before ? Number(before) : undefined,
        limit: limit ? Number(limit) : 50,
      },
    );

    return messages.map((m) => ({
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
    }));
  }

  @Post()
  async sendMessage(
    @CurrentUser() user: User,
    @Body()
    body: {
      conversationId: string;
      type: string;
      content: string;
      metadata?: Record<string, unknown>;
    },
  ) {
    const message = await this.messagesService.sendMessage(
      body.conversationId,
      user.id,
      body.type,
      body.content,
      body.metadata,
    );

    return {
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
      isDeleted: message.isDeleted,
    };
  }

  @Delete(':id')
  async deleteMessage(
    @Param('id') id: string,
    @CurrentUser() user: User,
  ) {
    await this.messagesService.deleteMessage(id, user.id);
    return { success: true };
  }

  @Get('search')
  async searchMessages(
    @CurrentUser() user: User,
    @Query('q') query: string,
    @Query('conversationId') conversationId?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    if (!query || query.trim().length < 1) {
      return { messages: [], total: 0 };
    }

    const result = await this.messagesService.searchMessages(
      user.id,
      query.trim(),
      conversationId,
      limit ? Number(limit) : 20,
      offset ? Number(offset) : 0,
    );

    return {
      messages: result.messages.map((m) => ({
        id: m.id,
        conversationId: m.conversationId,
        senderId: m.senderId,
        senderName: m.sender?.displayName,
        senderAvatar: m.sender?.avatarUrl,
        seqId: Number(m.seqId),
        type: m.type,
        content: m.content,
        metadata: m.metadata,
        createdAt: m.createdAt.toISOString(),
        isDeleted: m.isDeleted,
      })),
      total: result.total,
    };
  }
}
