import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { UserModule } from './user/user.module.js';
import { DatabaseModule } from './database/database.module.js';
import { QuestionsModule } from './questions/questions.module.js';

@Module({
  imports: [AuthModule, UserModule, DatabaseModule, QuestionsModule],
})
export class AppModule {}
