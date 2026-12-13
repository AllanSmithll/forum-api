import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import type { CreateAnswerDto } from './dto/create-answer.dto.js';
import type { UpdateAnswerDto } from './dto/update-answer.dto.js';
import {
  ANSWER_FIELDS,
  type Answer,
  type AnswerWithAuthor,
} from './entities/answer.entity.js';

@Injectable()
export class AnswersService {
  constructor(private readonly prisma: PrismaService) {}

  async listAnswers(questionId: number): Promise<AnswerWithAuthor[]> {
    await this.assertQuestionExists(questionId);
    return this.findByQuestion(questionId);
  }

  async findByQuestion(questionId: number): Promise<AnswerWithAuthor[]> {
    return this.selectWithAuthor({ questionId });
  }

  async getAnswer(id: number): Promise<AnswerWithAuthor> {
    const [answer] = await this.selectWithAuthor({ id });
    if (!answer) {
      throw new NotFoundException(`Answer ${id} not found`);
    }
    return answer;
  }

  async findAnswer(id: number): Promise<Answer> {
    const answer = await this.prisma.orm.Answers.where({ id })
      .select(...ANSWER_FIELDS)
      .first();
    if (!answer) {
      throw new NotFoundException(`Answer ${id} not found`);
    }
    return answer;
  }

  async createAnswer(
    questionId: number,
    userId: number,
    input: CreateAnswerDto,
  ): Promise<Answer> {
    await this.assertQuestionExists(questionId);
    return this.prisma.orm.Answers.select(...ANSWER_FIELDS).create({
      body: input.body,
      questionId,
      userId,
    });
  }

  async updateAnswer(
    id: number,
    userId: number,
    input: UpdateAnswerDto,
  ): Promise<Answer> {
    const answer = await this.findAnswer(id);
    this.assertAuthor(answer.userId, userId);
    if (input.body === undefined) return answer;

    const updated = await this.prisma.orm.Answers.where({ id })
      .select(...ANSWER_FIELDS)
      .update({ body: input.body });
    if (!updated) {
      throw new NotFoundException(`Answer ${id} not found`);
    }
    return updated;
  }

  async deleteAnswer(id: number, userId: number): Promise<void> {
    const answer = await this.findAnswer(id);
    this.assertAuthor(answer.userId, userId);

    const deleted = await this.prisma.orm.Answers.where({ id })
      .select('id')
      .delete();
    if (!deleted) {
      throw new NotFoundException(`Answer ${id} not found`);
    }
  }

  private async selectWithAuthor(
    filter: { id: number } | { questionId: number },
  ): Promise<AnswerWithAuthor[]> {
    const { sql } = this.prisma;
    const plan = sql.Answers.innerJoin(sql.User, (f, fns) =>
      fns.eq(f.Answers.userId, f.User.id),
    )
      .select((f) => ({
        id: f.Answers.id,
        body: f.Answers.body,
        questionId: f.Answers.questionId,
        userId: f.Answers.userId,
        createdAt: f.Answers.createdAt,
        updatedAt: f.Answers.updatedAt,
        authorName: f.User.name,
      }))
      .where((f, fns) =>
        'id' in filter
          ? fns.eq(f.Answers.id, filter.id)
          : fns.eq(f.Answers.questionId, filter.questionId),
      )
      .orderBy((f) => f.Answers.id, { direction: 'asc' })
      .build();

    const rows = await this.prisma.query(plan).toArray();
    return rows.map(({ authorName, ...answer }) => ({
      ...answer,
      author: { id: answer.userId, name: authorName },
    }));
  }

  private async assertQuestionExists(questionId: number) {
    const question = await this.prisma.orm.Questions.where({ id: questionId })
      .select('id')
      .first();
    if (!question) {
      throw new NotFoundException(`Question ${questionId} not found`);
    }
  }

  private assertAuthor(authorId: number, userId: number) {
    if (authorId !== userId) {
      throw new ForbiddenException('Only the author can change this answer');
    }
  }
}
