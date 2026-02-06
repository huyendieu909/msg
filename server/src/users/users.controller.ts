import {
  Controller,
  Get,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { User } from '../entities/user.entity';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  async getMe(@CurrentUser() user: User) {
    const onlineUserIds = await this.usersService.getOnlineUserIds();
    return {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      isOnline: onlineUserIds.includes(user.id),
      lastSeen: user.lastSeen?.toISOString() || null,
      createdAt: user.createdAt.toISOString(),
    };
  }

  @Get('search')
  async search(
    @Query('q') query: string,
    @CurrentUser() user: User,
  ) {
    if (!query || query.trim().length < 1) {
      return [];
    }

    const users = await this.usersService.search(query.trim(), user.id);
    const onlineUserIds = await this.usersService.getOnlineUserIds();

    return users.map((u) => ({
      id: u.id,
      email: u.email,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      isOnline: onlineUserIds.includes(u.id),
      lastSeen: u.lastSeen?.toISOString() || null,
    }));
  }

  @Get('online')
  async getOnlineUsers() {
    return this.usersService.getOnlineUserIds();
  }
}
