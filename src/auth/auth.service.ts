import { Injectable, UnauthorizedException } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { DUMMY_PASSWORD_HASH, verifyPassword } from '../user/password.js';
import type { CreateUserDto } from '../user/dto/create-user.dto.js';
import { UserService } from '../user/user.service.js';
import type { SigninDto } from './dto/signin.dto.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UserService,
    private readonly tokenService: TokenService,
  ) {}

  signup(input: CreateUserDto) {
    return this.userService.createUser(input);
  }

  async signin({ email, password }: SigninDto) {
    const credentials = await this.userService.findCredentials(email);
    const valid = await verifyPassword(
      password,
      credentials?.password ?? DUMMY_PASSWORD_HASH,
    );
    if (!credentials || !valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return this.tokenService.issue(String(credentials.id), {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
  }
}
