import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { hashPassword } from './password.js';

export interface CreateUserInput {
  email: string;
  password: string;
  name?: string | null;
}

export type UpdateUserInput = Partial<CreateUserInput>;

const PUBLIC_FIELDS = [
  'id',
  'email',
  'name',
  'createdAt',
  'updatedAt',
] as const;

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  async listUsers() {
    return this.prisma.orm.User.select(...PUBLIC_FIELDS)
      .orderBy((u) => u.id.asc())
      .all();
  }

  async findUser(id: number) {
    const user = await this.prisma.orm.User.where({ id })
      .select(...PUBLIC_FIELDS)
      .first();
    if (!user) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return user;
  }

  async createUser(input: CreateUserInput) {
    const email = normalizeEmail(input.email);
    await this.assertEmailAvailable(email);

    return this.prisma.orm.User.select(...PUBLIC_FIELDS).create({
      email,
      name: input.name ?? null,
      password: await hashPassword(input.password),
    });
  }

  async updateUser(id: number, input: UpdateUserInput) {
    const data: { email?: string; name?: string | null; password?: string } =
      {};

    if (input.email !== undefined) {
      data.email = normalizeEmail(input.email);
      await this.assertEmailAvailable(data.email, id);
    }
    if (input.name !== undefined) {
      data.name = input.name;
    }
    if (input.password !== undefined) {
      data.password = await hashPassword(input.password);
    }

    const updated =
      Object.keys(data).length === 0
        ? await this.prisma.orm.User.where({ id })
            .select(...PUBLIC_FIELDS)
            .first()
        : await this.prisma.orm.User.where({ id })
            .select(...PUBLIC_FIELDS)
            .update(data);

    if (!updated) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return updated;
  }

  async deleteUser(id: number): Promise<void> {
    const [question, answer] = await Promise.all([
      this.prisma.orm.Questions.where({ userId: id }).select('id').first(),
      this.prisma.orm.Answers.where({ userId: id }).select('id').first(),
    ]);
    if (question || answer) {
      throw new ConflictException(
        'User has questions or answers and cannot be deleted',
      );
    }

    const deleted = await this.prisma.orm.User.where({ id })
      .select('id')
      .delete();
    if (!deleted) {
      throw new NotFoundException(`User ${id} not found`);
    }
  }

  private async assertEmailAvailable(email: string, exceptId?: number) {
    const existing = await this.prisma.orm.User.where({ email })
      .select('id')
      .first();
    if (existing && existing.id !== exceptId) {
      throw new ConflictException('Email already in use');
    }
  }
}
