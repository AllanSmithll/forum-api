import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { createSqlMock } from '../database/testing/sql-builder.mock.js';
import { AnswersService } from './answers.service.js';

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

describe('AnswersService', () => {
  let service: AnswersService;
  let Answers: ReturnType<typeof createCollectionMock>;
  let Questions: ReturnType<typeof createCollectionMock>;
  let sqlMock: ReturnType<typeof createSqlMock>;
  const answer = { id: 9, body: 'B', questionId: 5, userId: 1 };
  const row = { ...answer, createdAt: 'c', updatedAt: 'u', authorName: 'Ann' };

  beforeEach(async () => {
    Answers = createCollectionMock();
    Questions = createCollectionMock();
    sqlMock = createSqlMock();
    const prisma = {
      orm: { Answers: Answers.collection, Questions: Questions.collection },
      sql: sqlMock.sql,
      query: sqlMock.query,
    };

    const module = await Test.createTestingModule({
      providers: [AnswersService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(AnswersService);
  });

  describe('listAnswers', () => {
    it('joins each answer with its author', async () => {
      Questions.first.mockResolvedValue({ id: 5 });
      sqlMock.rows.mockReturnValue([row]);

      await expect(service.listAnswers(5)).resolves.toEqual([
        { ...answer, createdAt: 'c', updatedAt: 'u', author: { id: 1, name: 'Ann' } },
      ]);
      expect(sqlMock.calls.map((c) => c.method)).toEqual([
        'innerJoin',
        'select',
        'where',
        'orderBy',
        'build',
      ]);
      expect(sqlMock.query).toHaveBeenCalledWith(sqlMock.plan);
    });

    it('throws NotFoundException when the question does not exist', async () => {
      await expect(service.listAnswers(99)).rejects.toBeInstanceOf(NotFoundException);
      expect(sqlMock.query).not.toHaveBeenCalled();
    });
  });

  describe('getAnswer', () => {
    it('returns the answer with its author', async () => {
      sqlMock.rows.mockReturnValue([row]);

      await expect(service.getAnswer(9)).resolves.toMatchObject({
        id: 9,
        author: { id: 1, name: 'Ann' },
      });
    });

    it('throws NotFoundException when it does not exist', async () => {
      await expect(service.getAnswer(99)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('createAnswer', () => {
    it('stores the question and author ids', async () => {
      Questions.first.mockResolvedValue({ id: 5 });
      Answers.create.mockResolvedValue(answer);

      await expect(service.createAnswer(5, 1, { body: 'B' })).resolves.toEqual(answer);
      expect(Answers.create).toHaveBeenCalledWith({ body: 'B', questionId: 5, userId: 1 });
    });

    it('throws NotFoundException when the question does not exist', async () => {
      await expect(
        service.createAnswer(99, 1, { body: 'B' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(Answers.create).not.toHaveBeenCalled();
    });
  });

  describe('updateAnswer', () => {
    it('lets the author update the body', async () => {
      Answers.first.mockResolvedValue(answer);
      Answers.update.mockResolvedValue({ ...answer, body: 'New' });

      await expect(service.updateAnswer(9, 1, { body: 'New' })).resolves.toEqual({
        ...answer,
        body: 'New',
      });
      expect(Answers.update).toHaveBeenCalledWith({ body: 'New' });
    });

    it('returns the answer without writing when nothing is given', async () => {
      Answers.first.mockResolvedValue(answer);

      await expect(service.updateAnswer(9, 1, {})).resolves.toEqual(answer);
      expect(Answers.update).not.toHaveBeenCalled();
    });

    it('throws ForbiddenException for another user', async () => {
      Answers.first.mockResolvedValue(answer);

      await expect(
        service.updateAnswer(9, 2, { body: 'x' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(Answers.update).not.toHaveBeenCalled();
    });
  });

  describe('deleteAnswer', () => {
    it('lets the author delete it', async () => {
      Answers.first.mockResolvedValue(answer);
      Answers.delete.mockResolvedValue({ id: 9 });

      await expect(service.deleteAnswer(9, 1)).resolves.toBeUndefined();
    });

    it('throws ForbiddenException for another user', async () => {
      Answers.first.mockResolvedValue(answer);

      await expect(service.deleteAnswer(9, 2)).rejects.toBeInstanceOf(ForbiddenException);
      expect(Answers.delete).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when it does not exist', async () => {
      await expect(service.deleteAnswer(99, 1)).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
