import type { JwtClaims } from '@nestjs/authentication';
import type { User } from '../user/entities/user.entity.js';

export type AuthUser = User;

export type TokenPayload = JwtClaims & {
  sub: string;
  iat: number;
  exp: number;
  jti: string;
  amr?: string[];
};

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    session: TokenPayload;
    refreshTokens: false;
  }
}
