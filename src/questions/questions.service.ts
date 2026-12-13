import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { CreateQuestionDto } from './dto/create-question.dto.js';
import type { UpdateQuestionDto } from './dto/update-question.dto.js';
import {
  QUESTION_FIELDS,
  type Question,
} from './entities/question.entity.js';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  async listQuestions(): Promise<Question[]> {
    return this.prisma.orm.Questions.select(...QUESTION_FIELDS)
      .orderBy((q) => q.id.desc())
      .all();
  }

  async findQuestion(id: number): Promise<Question> {
    const question = await this.prisma.orm.Questions.where({ id })
      .select(...QUESTION_FIELDS)
      .first();
    if (!question) {
      throw new NotFoundException(`Question ${id} not found`);
    }
    return question;
  }

  async createQuestion(
    userId: number,
    input: CreateQuestionDto,
  ): Promise<Question> {
    return this.prisma.orm.Questions.select(...QUESTION_FIELDS).create({
      title: input.title,
      body: input.body,
      userId,
    });
  }

  async updateQuestion(
    id: number,
    userId: number,
    input: UpdateQuestionDto,
  ): Promise<Question> {
    const question = await this.findQuestion(id);
    this.assertAuthor(question.userId, userId);

    const data: { title?: string; body?: string } = {};
    if (input.title !== undefined) data.title = input.title;
    if (input.body !== undefined) data.body = input.body;
    if (Object.keys(data).length === 0) return question;

    const updated = await this.prisma.orm.Questions.where({ id })
      .select(...QUESTION_FIELDS)
      .update(data);
    if (!updated) {
      throw new NotFoundException(`Question ${id} not found`);
    }
    return updated;
  }

  async deleteQuestion(id: number, userId: number): Promise<void> {
    const question = await this.findQuestion(id);
    this.assertAuthor(question.userId, userId);

    const answer = await this.prisma.orm.Answers.where({ questionId: id })
      .select('id')
      .first();
    if (answer) {
      throw new ConflictException(
        'Question has answers and cannot be deleted',
      );
    }

    const deleted = await this.prisma.orm.Questions.where({ id })
      .select('id')
      .delete();
    if (!deleted) {
      throw new NotFoundException(`Question ${id} not found`);
    }
  }

  private assertAuthor(authorId: number, userId: number) {
    if (authorId !== userId) {
      throw new ForbiddenException('Only the author can change this question');
    }
  }
}
