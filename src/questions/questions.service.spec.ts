import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AnswersService } from '../answers/answers.service.js';
import { PrismaService } from '../database/prisma.service.js';
import { createSqlMock } from '../database/testing/sql-builder.mock.js';
import { QuestionsService } from './questions.service.js';

function createCollectionMock() {
  const first = vi.fn().mockResolvedValue(null);
  const update = vi.fn();
  const del = vi.fn();
  const create = vi.fn();
  const collection = {
    where: vi.fn(() => ({ select: vi.fn(() => ({ first, update, delete: del })) })),
    select: vi.fn(() => ({ create })),
  };
  return { collection, first, update, delete: del, create };
}

describe('QuestionsService', () => {
  let service: QuestionsService;
  let Questions: ReturnType<typeof createCollectionMock>;
  let Answers: ReturnType<typeof createCollectionMock>;
  let sqlMock: ReturnType<typeof createSqlMock>;
  const answersService = { findByQuestion: vi.fn() };
  const question = { id: 5, title: 'T', body: 'B', userId: 1 };
  const row = { ...question, createdAt: 'c', updatedAt: 'u', authorName: 'Ann' };
  const withAuthor = {
    ...question,
    createdAt: 'c',
    updatedAt: 'u',
    author: { id: 1, name: 'Ann' },
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    Questions = createCollectionMock();
    Answers = createCollectionMock();
    sqlMock = createSqlMock();
    const prisma = {
      orm: { Questions: Questions.collection, Answers: Answers.collection },
      sql: sqlMock.sql,
      query: sqlMock.query,
    };

    const module = await Test.createTestingModule({
      providers: [
        QuestionsService,
        { provide: PrismaService, useValue: prisma },
        { provide: AnswersService, useValue: answersService },
      ],
    }).compile();

    service = module.get(QuestionsService);
  });

  it('listQuestions joins each question with its author, without a filter', async () => {
    sqlMock.rows.mockReturnValue([row]);

    await expect(service.listQuestions()).resolves.toEqual([withAuthor]);
    expect(sqlMock.calls.map((c) => c.method)).toEqual([
      'innerJoin',
      'select',
      'orderBy',
      'build',
    ]);
  });

  describe('getQuestion', () => {
    it('returns the question with its author and answers', async () => {
      sqlMock.rows.mockReturnValue([row]);
      const answers = [{ id: 9, author: { id: 2, name: 'Bob' } }];
      answersService.findByQuestion.mockResolvedValue(answers);

      await expect(service.getQuestion(5)).resolves.toEqual({ ...withAuthor, answers });
      expect(sqlMock.calls.map((c) => c.method)).toContain('where');
      expect(answersService.findByQuestion).toHaveBeenCalledWith(5);
    });

    it('throws NotFoundException when it does not exist', async () => {
      await expect(service.getQuestion(99)).rejects.toBeInstanceOf(NotFoundException);
      expect(answersService.findByQuestion).not.toHaveBeenCalled();
    });
  });

  describe('findQuestion', () => {
    it('returns the question', async () => {
      Questions.first.mockResolvedValue(question);

      await expect(service.findQuestion(5)).resolves.toEqual(question);
      expect(Questions.collection.where).toHaveBeenCalledWith({ id: 5 });
    });

    it('throws NotFoundException when it does not exist', async () => {
      await expect(service.findQuestion(99)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  it('createQuestion stores the author id', async () => {
    Questions.create.mockResolvedValue(question);

    await service.createQuestion(1, { title: 'T', body: 'B' });

    expect(Questions.create).toHaveBeenCalledWith({ title: 'T', body: 'B', userId: 1 });
  });

  describe('updateQuestion', () => {
    it('lets the author update the given fields', async () => {
      Questions.first.mockResolvedValue(question);
      Questions.update.mockResolvedValue({ ...question, title: 'New' });

      await expect(service.updateQuestion(5, 1, { title: 'New' })).resolves.toEqual({
        ...question,
        title: 'New',
      });
      expect(Questions.update).toHaveBeenCalledWith({ title: 'New' });
    });

    it('returns the question without writing when nothing is given', async () => {
      Questions.first.mockResolvedValue(question);

      await expect(service.updateQuestion(5, 1, {})).resolves.toEqual(question);
      expect(Questions.update).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException for another user', async () => {
      Questions.first.mockResolvedValue(question);

      await expect(
        service.updateQuestion(5, 2, { title: 'x' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(Questions.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when it does not exist', async () => {
      await expect(
        service.updateQuestion(99, 1, { title: 'x' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteQuestion', () => {
    it('lets the author delete it', async () => {
      Questions.first.mockResolvedValue(question);
      Questions.delete.mockResolvedValue({ id: 5 });

      await expect(service.deleteQuestion(5, 1)).resolves.toBeUndefined();
      expect(Questions.delete).toHaveBeenCalled();
    });

    it('throws ForbiddenException for another user', async () => {
      Questions.first.mockResolvedValue(question);

      await expect(service.deleteQuestion(5, 2)).rejects.toBeInstanceOf(ForbiddenException);
      expect(Questions.delete).not.toHaveBeenCalled();
    });

    it('throws ConflictException when it has answers', async () => {
      Questions.first.mockResolvedValue(question);
      Answers.first.mockResolvedValue({ id: 9 });

      await expect(service.deleteQuestion(5, 1)).rejects.toBeInstanceOf(ConflictException);
      expect(Answers.collection.where).toHaveBeenCalledWith({ questionId: 5 });
      expect(Questions.delete).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when it does not exist', async () => {
      await expect(service.deleteQuestion(99, 1)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
