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
import { questionIdSchema } from '../questions/dto/question-id.dto.js';
import { AnswersService } from './answers.service.js';
import { answerIdSchema } from './dto/answer-id.dto.js';
import {
  createAnswerSchema,
  type CreateAnswerDto,
} from './dto/create-answer.dto.js';
import {
  updateAnswerSchema,
  type UpdateAnswerDto,
} from './dto/update-answer.dto.js';

@Controller()
@UseGuards(AuthGuard)
export class AnswersController {
  constructor(private readonly answersService: AnswersService) {}

  @Get('questions/:questionId/answers')
  list(@Param('questionId', { schema: questionIdSchema }) questionId: number) {
    return this.answersService.listAnswers(questionId);
  }

  @Post('questions/:questionId/answers')
  create(
    @CurrentUser() user: AuthUser,
    @Param('questionId', { schema: questionIdSchema }) questionId: number,
    @Body({ schema: createAnswerSchema }) body: CreateAnswerDto,
  ) {
    return this.answersService.createAnswer(questionId, user.id, body);
  }

  @Get('answers/:id')
  findOne(@Param('id', { schema: answerIdSchema }) id: number) {
    return this.answersService.getAnswer(id);
  }

  @Patch('answers/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: answerIdSchema }) id: number,
    @Body({ schema: updateAnswerSchema }) body: UpdateAnswerDto,
  ) {
    return this.answersService.updateAnswer(id, user.id, body);
  }

  @Delete('answers/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', { schema: answerIdSchema }) id: number,
  ) {
    return this.answersService.deleteAnswer(id, user.id);
  }
}
