import { Module } from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { UserModule } from '../user/user.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';

@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      globalGuard: false,
      useFactory: () => ({
        accessToken: { key: process.env['JWT_SECRET'] ?? '', ttl: '15m' },
        refreshToken: false,
      }),
    }),
    UserModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthProvider],
})
export class AuthModule {}
