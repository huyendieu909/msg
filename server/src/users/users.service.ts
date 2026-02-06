import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { User } from '../entities/user.entity';
import { RedisService } from '../redis/redis.service';

const ONLINE_USERS_KEY = 'online_users';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly redisService: RedisService,
  ) {}

  async create(data: {
    email: string;
    displayName: string;
    avatarUrl: string | null;
    oauthProvider: string;
    oauthId: string;
  }): Promise<User> {
    const user = this.userRepository.create(data);
    return this.userRepository.save(user);
  }

  async findById(id: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { email } });
  }

  async findByOAuthId(provider: string, oauthId: string): Promise<User | null> {
    return this.userRepository.findOne({
      where: { oauthProvider: provider, oauthId },
    });
  }

  async update(id: string, data: Partial<Pick<User, 'displayName' | 'avatarUrl' | 'oauthProvider' | 'oauthId' | 'isOnline' | 'lastSeen'>>): Promise<User> {
    await this.userRepository.update(id, data);
    return this.userRepository.findOneOrFail({ where: { id } });
  }

  async search(query: string, excludeUserId?: string): Promise<User[]> {
    const qb = this.userRepository
      .createQueryBuilder('user')
      .where(
        '(user.displayName ILIKE :query OR user.email ILIKE :query)',
        { query: `%${query}%` },
      )
      .limit(20);

    if (excludeUserId) {
      qb.andWhere('user.id != :excludeUserId', { excludeUserId });
    }

    return qb.getMany();
  }

  async setOnline(userId: string): Promise<void> {
    await this.redisService.sadd(ONLINE_USERS_KEY, userId);
    await this.userRepository.update(userId, { isOnline: true });
  }

  async setOffline(userId: string): Promise<void> {
    await this.redisService.srem(ONLINE_USERS_KEY, userId);
    const now = new Date();
    await this.userRepository.update(userId, {
      isOnline: false,
      lastSeen: now,
    });
  }

  async isOnline(userId: string): Promise<boolean> {
    return this.redisService.sismember(ONLINE_USERS_KEY, userId);
  }

  async getOnlineUserIds(): Promise<string[]> {
    return this.redisService.smembers(ONLINE_USERS_KEY);
  }
}
