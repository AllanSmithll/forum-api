import { Module } from '@nestjs/common';
import { AnswersModule } from './answers/answers.module.js';
import { AuthModule } from './auth/auth.module.js';
import { DatabaseModule } from './database/database.module.js';
import { QuestionsModule } from './questions/questions.module.js';
import { UserModule } from './user/user.module.js';

@Module({
  imports: [
    AuthModule,
    UserModule,
    DatabaseModule,
    QuestionsModule,
    AnswersModule,
  ],
})
export class AppModule {}
