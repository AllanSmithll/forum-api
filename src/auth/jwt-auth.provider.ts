import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { UserService } from '../user/user.service.js';
import type { AuthUser } from './auth.types.js';

@Injectable()
export class JwtAuthProvider extends JwtBearerProvider<AuthUser> {
  constructor(
    private readonly userService: UserService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected validate(claims: JwtClaims) {
    const id = Number(claims.sub);
    if (!Number.isSafeInteger(id) || id <= 0) return null;
    return this.userService.findUserOrNull(id);
  }
}
