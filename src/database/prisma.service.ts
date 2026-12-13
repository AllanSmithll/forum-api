import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import sqlite from '@prisma/orm-sqlite/runtime';
import { contract } from '../prisma/db.js';

function createClient() {
  const path = process.env['DATABASE_URL'];
  if (!path) {
    throw new Error('DATABASE_URL is not set');
  }
  return sqlite({ contract, path });
}

type PrismaClient = ReturnType<typeof createClient>;

@Injectable()
export class PrismaService implements OnModuleInit, OnModuleDestroy {
  private readonly client: PrismaClient = createClient();

  get orm(): PrismaClient['orm'] {
    return this.client.orm;
  }

  get sql(): PrismaClient['sql'] {
    return this.client.sql;
  }

  transaction: PrismaClient['transaction'] = (fn, options) =>
    this.client.transaction(fn, options);

  get query(): PrismaClient['query'] {
    return this.client.query.bind(this.client);
  }

  async onModuleInit() {
    await this.client.connect();
  }

  async onModuleDestroy() {
    await this.client.close();
  }
}
