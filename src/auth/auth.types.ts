import type { User } from '../user/entities/user.entity.js';

export type AuthUser = User;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}
