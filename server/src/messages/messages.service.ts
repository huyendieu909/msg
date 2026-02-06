import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, MoreThan } from 'typeorm';
import { Message } from '../entities/message.entity';
import { ConversationsService } from '../conversations/conversations.service';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
    private readonly conversationsService: ConversationsService,
  ) {}

  async sendMessage(
    conversationId: string,
    senderId: string,
    type: string,
    content: string,
    metadata?: Record<string, unknown>,
  ): Promise<Message> {
    const isMember = await this.conversationsService.isMember(
      conversationId,
      senderId,
    );
    if (!isMember) {
      throw new ForbiddenException('Not a member of this conversation');
    }

    // Atomically increment conversation sequence ID
    const seqId = await this.conversationsService.incrementSeqId(conversationId);

    const message = this.messageRepo.create({
      conversationId,
      senderId,
      seqId,
      type: type as any,
      content,
      metadata: metadata || null,
    });

    const saved = await this.messageRepo.save(message);

    // Update search vector for full-text search
    if (type === 'text' && content) {
      await this.messageRepo.query(
        `UPDATE messages SET search_vector = to_tsvector('english', $1) WHERE id = $2`,
        [content, saved.id],
      );
    }

    return this.messageRepo.findOne({
      where: { id: saved.id },
      relations: ['sender'],
    }) as Promise<Message>;
  }

  async getMessages(
    conversationId: string,
    userId: string,
    options: { before?: number; limit?: number } = {},
  ): Promise<Message[]> {
    const isMember = await this.conversationsService.isMember(
      conversationId,
      userId,
    );
    if (!isMember) {
      throw new ForbiddenException('Not a member of this conversation');
    }

    const limit = options.limit || 50;
    const qb = this.messageRepo
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .where('message.conversationId = :conversationId', { conversationId })
      .orderBy('message.seqId', 'DESC')
      .take(limit);

    if (options.before) {
      qb.andWhere('message.seqId < :before', { before: options.before });
    }

    const messages = await qb.getMany();
    return messages.reverse(); // Return in chronological order
  }

  async getMessagesAfterSeqId(
    conversationId: string,
    afterSeqId: number,
    limit: number = 200,
  ): Promise<Message[]> {
    return this.messageRepo.find({
      where: {
        conversationId,
        seqId: MoreThan(afterSeqId),
      },
      relations: ['sender'],
      order: { seqId: 'ASC' },
      take: limit,
    });
  }

  async searchMessages(
    userId: string,
    query: string,
    conversationId?: string,
    limit: number = 20,
    offset: number = 0,
  ): Promise<{ messages: Message[]; total: number }> {
    const qb = this.messageRepo
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.sender', 'sender')
      .innerJoin(
        'conversation_members',
        'cm',
        'cm.conversation_id = message.conversation_id AND cm.user_id = :userId',
        { userId },
      )
      .where("message.search_vector @@ plainto_tsquery('english', :query)", {
        query,
      })
      .andWhere('message.is_deleted = false');

    if (conversationId) {
      qb.andWhere('message.conversationId = :conversationId', {
        conversationId,
      });
    }

    const total = await qb.getCount();

    const messages = await qb
      .orderBy('message.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getMany();

    return { messages, total };
  }

  async deleteMessage(
    messageId: string,
    userId: string,
  ): Promise<Message> {
    const message = await this.messageRepo.findOne({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    if (message.senderId !== userId) {
      throw new ForbiddenException('Can only delete own messages');
    }

    message.isDeleted = true;
    message.content = '';
    return this.messageRepo.save(message);
  }
}
