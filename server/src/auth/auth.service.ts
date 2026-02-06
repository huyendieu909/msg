import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { User } from '../entities/user.entity';

export interface GoogleProfile {
  id: string;
  email: string;
  displayName: string;
  photos?: { value: string }[];
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {}

  async validateGoogleUser(profile: GoogleProfile): Promise<User> {
    let user = await this.usersService.findByOAuthId('google', profile.id);

    if (!user) {
      user = await this.usersService.findByEmail(profile.email);
      if (user) {
        // Link existing account to Google
        user.oauthProvider = 'google';
        user.oauthId = profile.id;
        user = await this.usersService.update(user.id, {
          oauthProvider: 'google',
          oauthId: profile.id,
        });
      } else {
        // Create new user
        user = await this.usersService.create({
          email: profile.email,
          displayName: profile.displayName,
          avatarUrl: profile.photos?.[0]?.value || null,
          oauthProvider: 'google',
          oauthId: profile.id,
        });
      }
    }

    return user;
  }

  generateTokens(user: User): { accessToken: string; refreshToken: string } {
    const payload = { sub: user.id, email: user.email };

    const accessToken = this.jwtService.sign(payload);

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_REFRESH_SECRET', 'refresh-secret'),
      expiresIn: this.configService.get('JWT_REFRESH_EXPIRATION', '7d'),
    });

    return { accessToken, refreshToken };
  }

  async refreshTokens(refreshToken: string): Promise<{ accessToken: string; refreshToken: string } | null> {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get('JWT_REFRESH_SECRET', 'refresh-secret'),
      });

      const user = await this.usersService.findById(payload.sub);
      if (!user) {
        return null;
      }

      return this.generateTokens(user);
    } catch {
      return null;
    }
  }

  async validateJwtPayload(payload: { sub: string; email: string }): Promise<User | null> {
    return this.usersService.findById(payload.sub);
  }

  /**
   * Dev-only: create or find a user by email for quick testing
   */
  async devLogin(email: string, displayName: string): Promise<{ user: User; tokens: { accessToken: string; refreshToken: string } }> {
    let user = await this.usersService.findByEmail(email);

    if (!user) {
      user = await this.usersService.create({
        email,
        displayName,
        avatarUrl: null,
        oauthProvider: 'dev',
        oauthId: `dev-${email}`,
      });
    }

    const tokens = this.generateTokens(user);
    return { user, tokens };
  }
}
