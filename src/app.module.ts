import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { UserService } from './user/user.service.js';
import { UserModule } from './user/user.module.js';

@Module({
  imports: [AuthModule, UserModule],
  providers: [UserService],
})
export class AppModule {}
