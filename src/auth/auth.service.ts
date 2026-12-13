import { Injectable } from '@nestjs/common';
import type { CreateUserDto } from '../user/user.schemas.js';
import { UserService } from '../user/user.service.js';

@Injectable()
export class AuthService {
  constructor(private readonly userService: UserService) {}

  signup(input: CreateUserDto) {
    return this.userService.createUser(input);
  }
}
