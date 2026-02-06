import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Conversation } from '../entities/conversation.entity';
import { ConversationMember } from '../entities/conversation-member.entity';
import { Message } from '../entities/message.entity';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectRepository(Conversation)
    private readonly conversationRepo: Repository<Conversation>,
    @InjectRepository(ConversationMember)
    private readonly memberRepo: Repository<ConversationMember>,
    @InjectRepository(Message)
    private readonly messageRepo: Repository<Message>,
  ) {}

  async createDirect(userId: string, targetUserId: string): Promise<Conversation> {
    if (userId === targetUserId) {
      throw new BadRequestException('Cannot create conversation with yourself');
    }

    // Check if direct conversation already exists
    const existing = await this.findDirectConversation(userId, targetUserId);
    if (existing) {
      return existing;
    }

    const conversation = this.conversationRepo.create({
      type: 'direct',
      name: null,
    });
    const saved = await this.conversationRepo.save(conversation);

    // Add both members
    await this.memberRepo.save([
      this.memberRepo.create({
        conversationId: saved.id,
        userId,
        role: 'member',
      }),
      this.memberRepo.create({
        conversationId: saved.id,
        userId: targetUserId,
        role: 'member',
      }),
    ]);

    return this.findById(saved.id) as Promise<Conversation>;
  }

  async createGroup(
    creatorId: string,
    name: string,
    memberIds: string[],
  ): Promise<Conversation> {
    if (!name || name.trim().length === 0) {
      throw new BadRequestException('Group name is required');
    }

    const allMemberIds = [...new Set([creatorId, ...memberIds])];

    const conversation = this.conversationRepo.create({
      type: 'group',
      name: name.trim(),
    });
    const saved = await this.conversationRepo.save(conversation);

    const members = allMemberIds.map((id) =>
      this.memberRepo.create({
        conversationId: saved.id,
        userId: id,
        role: id === creatorId ? 'admin' : 'member',
      }),
    );
    await this.memberRepo.save(members);

    return this.findById(saved.id) as Promise<Conversation>;
  }

  async findById(id: string): Promise<Conversation | null> {
    return this.conversationRepo.findOne({
      where: { id },
      relations: ['members', 'members.user'],
    });
  }

  async findDirectConversation(
    userId1: string,
    userId2: string,
  ): Promise<Conversation | null> {
    const result = await this.conversationRepo
      .createQueryBuilder('c')
      .innerJoin('c.members', 'm1', 'm1.userId = :userId1', { userId1 })
      .innerJoin('c.members', 'm2', 'm2.userId = :userId2', { userId2 })
      .where('c.type = :type', { type: 'direct' })
      .getOne();

    if (result) {
      return this.findById(result.id);
    }
    return null;
  }

  async getUserConversations(userId: string): Promise<any[]> {
    const memberships = await this.memberRepo.find({
      where: { userId },
      relations: ['conversation', 'conversation.members', 'conversation.members.user'],
    });

    const conversations = await Promise.all(
      memberships.map(async (m) => {
        const conv = m.conversation;

        // Get last message
        const lastMessage = await this.messageRepo.findOne({
          where: { conversationId: conv.id },
          order: { seqId: 'DESC' },
          relations: ['sender'],
        });

        // Calculate unread count
        const unreadCount = await this.messageRepo.count({
          where: {
            conversationId: conv.id,
          },
        });

        const readCount = m.lastReadSeqId;

        return {
          id: conv.id,
          type: conv.type,
          name: conv.name,
          avatarUrl: conv.avatarUrl,
          lastSeqId: Number(conv.lastSeqId),
          createdAt: conv.createdAt.toISOString(),
          updatedAt: conv.updatedAt.toISOString(),
          members: conv.members.map((member) => ({
            userId: member.userId,
            role: member.role,
            lastReadSeqId: Number(member.lastReadSeqId),
            joinedAt: member.joinedAt.toISOString(),
            user: member.user
              ? {
                  id: member.user.id,
                  email: member.user.email,
                  displayName: member.user.displayName,
                  avatarUrl: member.user.avatarUrl,
                  isOnline: member.user.isOnline,
                  lastSeen: member.user.lastSeen?.toISOString() || null,
                }
              : null,
          })),
          lastMessage: lastMessage
            ? {
                id: lastMessage.id,
                content: lastMessage.isDeleted ? 'Message deleted' : lastMessage.content,
                type: lastMessage.type,
                senderId: lastMessage.senderId,
                senderName: lastMessage.sender?.displayName,
                seqId: Number(lastMessage.seqId),
                createdAt: lastMessage.createdAt.toISOString(),
              }
            : null,
          unreadCount: Math.max(0, Number(conv.lastSeqId) - Number(readCount)),
          myMembership: {
            role: m.role,
            lastReadSeqId: Number(m.lastReadSeqId),
          },
        };
      }),
    );

    // Sort by last message time (most recent first)
    conversations.sort((a, b) => {
      const timeA = a.lastMessage?.createdAt || a.createdAt;
      const timeB = b.lastMessage?.createdAt || b.createdAt;
      return new Date(timeB).getTime() - new Date(timeA).getTime();
    });

    return conversations;
  }

  async isMember(conversationId: string, userId: string): Promise<boolean> {
    const member = await this.memberRepo.findOne({
      where: { conversationId, userId },
    });
    return !!member;
  }

  async getMember(
    conversationId: string,
    userId: string,
  ): Promise<ConversationMember | null> {
    return this.memberRepo.findOne({
      where: { conversationId, userId },
    });
  }

  async addMembers(
    conversationId: string,
    requesterId: string,
    memberIds: string[],
  ): Promise<void> {
    const conversation = await this.findById(conversationId);
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (conversation.type !== 'group') {
      throw new BadRequestException('Cannot add members to direct conversation');
    }

    const requesterMember = await this.getMember(conversationId, requesterId);
    if (!requesterMember || requesterMember.role !== 'admin') {
      throw new ForbiddenException('Only admins can add members');
    }

    const existingMemberIds = conversation.members.map((m) => m.userId);
    const newMemberIds = memberIds.filter(
      (id) => !existingMemberIds.includes(id),
    );

    if (newMemberIds.length === 0) {
      return;
    }

    const newMembers = newMemberIds.map((id) =>
      this.memberRepo.create({
        conversationId,
        userId: id,
        role: 'member',
      }),
    );
    await this.memberRepo.save(newMembers);
  }

  async removeMember(
    conversationId: string,
    requesterId: string,
    userId: string,
  ): Promise<void> {
    const conversation = await this.findById(conversationId);
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (conversation.type !== 'group') {
      throw new BadRequestException('Cannot remove members from direct conversation');
    }

    // Allow removing self, or admin can remove others
    if (requesterId !== userId) {
      const requesterMember = await this.getMember(conversationId, requesterId);
      if (!requesterMember || requesterMember.role !== 'admin') {
        throw new ForbiddenException('Only admins can remove other members');
      }
    }

    await this.memberRepo.delete({ conversationId, userId });
  }

  async getConversationMemberIds(conversationId: string): Promise<string[]> {
    const members = await this.memberRepo.find({
      where: { conversationId },
      select: ['userId'],
    });
    return members.map((m) => m.userId);
  }

  async updateLastReadSeqId(
    conversationId: string,
    userId: string,
    seqId: number,
  ): Promise<void> {
    await this.memberRepo.update(
      { conversationId, userId },
      { lastReadSeqId: seqId },
    );
  }

  async incrementSeqId(conversationId: string): Promise<number> {
    const result = await this.conversationRepo
      .createQueryBuilder()
      .update(Conversation)
      .set({ lastSeqId: () => '"last_seq_id" + 1' })
      .where('id = :id', { id: conversationId })
      .returning('last_seq_id')
      .execute();

    return Number(result.raw[0].last_seq_id);
  }
}
