import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { idSchema } from '../common/schemas/id.schema.js';
import {
  createQuestionSchema,
  type CreateQuestionDto,
} from './dto/create-question.dto.js';
import {
  updateQuestionSchema,
  type UpdateQuestionDto,
} from './dto/update-question.dto.js';
import { QuestionsService } from './questions.service.js';

@Controller('questions')
@UseGuards(AuthGuard)
export class QuestionsController {
  constructor(private readonly questionsService: QuestionsService) {}

  @Get()
  list() {
    return this.questionsService.listQuestions();
  }

  @Get(':id')
  findOne(@Param('id', { schema: idSchema }) id: number) {
    return this.questionsService.getQuestion(id);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createQuestionSchema }) body: CreateQuestionDto,
  ) {
    return this.questionsService.createQuestion(user.id, body);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: number,
    @Body({ schema: updateQuestionSchema }) body: UpdateQuestionDto,
  ) {
    return this.questionsService.updateQuestion(id, user.id, body);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: idSchema }) id: number,
  ) {
    return this.questionsService.deleteQuestion(id, user.id);
  }
}
