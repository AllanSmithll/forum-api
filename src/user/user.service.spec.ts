import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../database/prisma.service.js';
import { verifyPassword } from './password.js';
import { UserService } from './user.service.js';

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

describe('UserService', () => {
  let service: UserService;
  let User: ReturnType<typeof createCollectionMock>;
  let Questions: ReturnType<typeof createCollectionMock>;
  let Answers: ReturnType<typeof createCollectionMock>;

  beforeEach(async () => {
    User = createCollectionMock();
    Questions = createCollectionMock();
    Answers = createCollectionMock();
    const prisma = {
      orm: {
        User: User.collection,
        Questions: Questions.collection,
        Answers: Answers.collection,
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [UserService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<UserService>(UserService);
  });

  describe('findUser', () => {
    it('returns the user without the password', async () => {
      User.first.mockResolvedValue({ id: 1 });

      await expect(service.findUser(1)).resolves.toEqual({ id: 1 });
      expect(User.collection.where).toHaveBeenCalledWith({ id: 1 });
    });

    it('throws NotFoundException when the user does not exist', async () => {
      await expect(service.findUser(99)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('findCredentials', () => {
    it('looks the user up by normalized email and selects the password hash', async () => {
      User.first.mockResolvedValue({ id: 1, password: 'hash' });

      await expect(service.findCredentials(' A@B.com ')).resolves.toEqual({
        id: 1,
        password: 'hash',
      });
      expect(User.collection.where).toHaveBeenCalledWith({ email: 'a@b.com' });
    });
  });

  describe('createUser', () => {
    it('creates the user with a normalized email and a hashed password', async () => {
      User.create.mockImplementation(async (data: { email: string }) => ({
        id: 1,
        email: data.email,
        name: 'Alice',
      }));

      const user = await service.createUser({
        email: '  Alice@Example.com ',
        password: 'secret123',
        name: 'Alice',
      });

      expect(user).toEqual({ id: 1, email: 'alice@example.com', name: 'Alice' });
      expect(User.collection.where).toHaveBeenCalledWith({ email: 'alice@example.com' });

      const data = User.create.mock.calls[0][0];
      expect(data.email).toBe('alice@example.com');
      expect(data.name).toBe('Alice');
      expect(data.password).not.toBe('secret123');
      await expect(verifyPassword('secret123', data.password)).resolves.toBe(true);
    });

    it('never selects the password in the returned row', async () => {
      User.create.mockResolvedValue({ id: 1 });

      await service.createUser({ email: 'a@b.com', password: 'x' });

      expect(User.collection.select).toHaveBeenCalledWith(
        'id',
        'email',
        'name',
        'createdAt',
        'updatedAt',
      );
    });

    it('stores a null name when none is given', async () => {
      User.create.mockResolvedValue({ id: 1 });

      await service.createUser({ email: 'a@b.com', password: 'x' });

      expect(User.create.mock.calls[0][0].name).toBeNull();
    });

    it('throws ConflictException when the email is taken', async () => {
      User.first.mockResolvedValue({ id: 7 });

      await expect(
        service.createUser({ email: 'a@b.com', password: 'x' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(User.create).not.toHaveBeenCalled();
    });
  });

  describe('updateUser', () => {
    it('updates only the given fields, normalizing email and hashing password', async () => {
      User.update.mockResolvedValue({ id: 1, email: 'new@b.com' });

      const user = await service.updateUser(1, {
        email: ' New@B.com ',
        password: 'newpass',
      });

      expect(user).toEqual({ id: 1, email: 'new@b.com' });
      expect(User.collection.where).toHaveBeenLastCalledWith({ id: 1 });
      const data = User.update.mock.calls[0][0];
      expect(Object.keys(data).sort()).toEqual(['email', 'password']);
      expect(data.email).toBe('new@b.com');
      await expect(verifyPassword('newpass', data.password)).resolves.toBe(true);
    });

    it('allows keeping the same email', async () => {
      User.first.mockResolvedValue({ id: 1 });
      User.update.mockResolvedValue({ id: 1 });

      await expect(service.updateUser(1, { email: 'a@b.com' })).resolves.toEqual({ id: 1 });
    });

    it('throws ConflictException when the email belongs to another user', async () => {
      User.first.mockResolvedValue({ id: 2 });

      await expect(
        service.updateUser(1, { email: 'a@b.com' }),
      ).rejects.toBeInstanceOf(ConflictException);
      expect(User.update).not.toHaveBeenCalled();
    });

    it('returns the current user without writing when nothing is given', async () => {
      User.first.mockResolvedValue({ id: 1 });

      await expect(service.updateUser(1, {})).resolves.toEqual({ id: 1 });
      expect(User.update).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the user does not exist', async () => {
      User.update.mockResolvedValue(null);

      await expect(
        service.updateUser(99, { name: 'x' }),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('deleteUser', () => {
    it('deletes the user', async () => {
      User.delete.mockResolvedValue({ id: 1 });

      await expect(service.deleteUser(1)).resolves.toBeUndefined();
      expect(User.collection.where).toHaveBeenCalledWith({ id: 1 });
      expect(User.delete).toHaveBeenCalled();
    });

    it('throws NotFoundException when the user does not exist', async () => {
      User.delete.mockResolvedValue(null);

      await expect(service.deleteUser(99)).rejects.toBeInstanceOf(NotFoundException);
    });

    it.each([
      ['questions', () => Questions],
      ['answers', () => Answers],
    ])('throws ConflictException when the user has %s', async (_, related) => {
      related().first.mockResolvedValue({ id: 5 });

      await expect(service.deleteUser(1)).rejects.toBeInstanceOf(ConflictException);
      expect(User.delete).not.toHaveBeenCalled();
    });
  });
});
