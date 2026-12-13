import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import {
  createUserSchema,
  type CreateUserDto,
} from '../user/dto/create-user.dto.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import type { AuthUser, TokenPayload } from './auth.types.js';
import { JwtPayload } from './decorators/jwt-payload.decorator.js';
import { signinSchema, type SigninDto } from './dto/signin.dto.js';

@Controller('auth')
@UseGuards(AuthGuard)
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('signup')
  signup(@Body({ schema: createUserSchema }) body: CreateUserDto) {
    return this.authService.signup(body);
  }

  @Public()
  @Post('signin')
  @HttpCode(HttpStatus.OK)
  signin(@Body({ schema: signinSchema }) body: SigninDto) {
    return this.authService.signin(body);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user;
  }

  @Get('payload')
  payload(@JwtPayload() payload: TokenPayload) {
    return payload;
  }
}
