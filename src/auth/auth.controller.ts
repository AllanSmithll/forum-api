import { Body, Controller, Post } from '@nestjs/common';
import { createUserSchema, type CreateUserDto } from '../user/user.schemas.js';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  signup(@Body({ schema: createUserSchema }) body: CreateUserDto) {
    return this.authService.signup(body);
  }
}
