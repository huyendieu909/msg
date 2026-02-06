import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ConversationsService } from './conversations.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('conversations')
@UseGuards(JwtAuthGuard)
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Get()
  async list(@CurrentUser() user: User) {
    return this.conversationsService.getUserConversations(user.id);
  }

  @Post('direct')
  async createDirect(
    @CurrentUser() user: User,
    @Body() body: { targetUserId: string },
  ) {
    return this.conversationsService.createDirect(user.id, body.targetUserId);
  }

  @Post('group')
  async createGroup(
    @CurrentUser() user: User,
    @Body() body: { name: string; memberIds: string[] },
  ) {
    return this.conversationsService.createGroup(
      user.id,
      body.name,
      body.memberIds,
    );
  }

  @Get(':id')
  async getById(@Param('id') id: string, @CurrentUser() user: User) {
    const isMember = await this.conversationsService.isMember(id, user.id);
    if (!isMember) {
      return { error: 'Not a member of this conversation' };
    }
    return this.conversationsService.findById(id);
  }

  @Post(':id/members')
  async addMembers(
    @Param('id') id: string,
    @CurrentUser() user: User,
    @Body() body: { memberIds: string[] },
  ) {
    await this.conversationsService.addMembers(id, user.id, body.memberIds);
    return { success: true };
  }

  @Delete(':id/members/:userId')
  async removeMember(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @CurrentUser() user: User,
  ) {
    await this.conversationsService.removeMember(id, user.id, userId);
    return { success: true };
  }
}
