import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';
import { ConfigService } from '@nestjs/config';
import { AuthService, GoogleProfile } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthService,
  ) {
    super({
      clientID: configService.get('GOOGLE_CLIENT_ID', 'google-client-id'),
      clientSecret: configService.get('GOOGLE_CLIENT_SECRET', 'google-client-secret'),
      callbackURL: configService.get(
        'GOOGLE_CALLBACK_URL',
        'http://localhost:3000/api/auth/google/callback',
      ),
      scope: ['email', 'profile'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: VerifyCallback,
  ): Promise<void> {
    const googleProfile: GoogleProfile = {
      id: profile.id,
      email: profile.emails[0].value,
      displayName: profile.displayName,
      photos: profile.photos,
    };

    const user = await this.authService.validateGoogleUser(googleProfile);
    done(null, user);
  }
}
