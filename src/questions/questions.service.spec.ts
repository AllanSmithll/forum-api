import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { QuestionsService } from './questions.service.js';

function createCollectionMock() {
  const first = vi.fn().mockResolvedValue(null);
  const update = vi.fn();
  const del = vi.fn();
  const create = vi.fn();
  const all = vi.fn();
  const collection = {
    where: vi.fn(() => ({ select: vi.fn(() => ({ first, update, delete: del })) })),
    select: vi.fn(() => ({ create, orderBy: vi.fn(() => ({ all })) })),
  };
  return { collection, first, update, delete: del, create, all };
}

describe('QuestionsService', () => {
  let service: QuestionsService;
  let Questions: ReturnType<typeof createCollectionMock>;
  let Answers: ReturnType<typeof createCollectionMock>;
  const question = { id: 5, title: 'T', body: 'B', userId: 1 };

  beforeEach(async () => {
    Questions = createCollectionMock();
    Answers = createCollectionMock();
    const prisma = {
      orm: { Questions: Questions.collection, Answers: Answers.collection },
    };

    const module = await Test.createTestingModule({
      providers: [QuestionsService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get(QuestionsService);
  });

  it('listQuestions returns all questions', async () => {
    Questions.all.mockResolvedValue([question]);

    await expect(service.listQuestions()).resolves.toEqual([question]);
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
