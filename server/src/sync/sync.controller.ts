import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { MessagesService } from '../messages/messages.service';
import { ConversationsService } from '../conversations/conversations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('sync')
@UseGuards(JwtAuthGuard)
export class SyncController {
  constructor(
    private readonly messagesService: MessagesService,
    private readonly conversationsService: ConversationsService,
  ) {}

  @Get(':conversationId')
  async syncConversation(
    @Param('conversationId') conversationId: string,
    @Query('afterSeqId') afterSeqId: string,
    @CurrentUser() user: User,
  ) {
    const isMember = await this.conversationsService.isMember(
      conversationId,
      user.id,
    );
    if (!isMember) {
      throw new ForbiddenException('Not a member of this conversation');
    }

    const seqId = afterSeqId ? Number(afterSeqId) : 0;
    const messages = await this.messagesService.getMessagesAfterSeqId(
      conversationId,
      seqId,
    );

    const conversation = await this.conversationsService.findById(conversationId);

    return {
      conversationId,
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
    };
  }

  @Post('bulk')
  async bulkSync(
    @Body()
    body: {
      conversations: { conversationId: string; afterSeqId: number }[];
    },
    @CurrentUser() user: User,
  ) {
    const results = await Promise.all(
      body.conversations.map(async ({ conversationId, afterSeqId }) => {
        const isMember = await this.conversationsService.isMember(
          conversationId,
          user.id,
        );
        if (!isMember) {
          return {
            conversationId,
            messages: [],
            latestSeqId: 0,
            error: 'Not a member',
          };
        }

        const messages = await this.messagesService.getMessagesAfterSeqId(
          conversationId,
          afterSeqId,
        );

        const conversation = await this.conversationsService.findById(conversationId);

        return {
          conversationId,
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
        };
      }),
    );

    return { conversations: results };
  }
}
