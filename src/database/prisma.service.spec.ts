import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from './prisma.service.js';

describe('PrismaService', () => {
  let module: TestingModule;
  let service: PrismaService;
  const originalUrl = process.env['DATABASE_URL'];

  beforeEach(async () => {
    process.env['DATABASE_URL'] = ':memory:';
    module = await Test.createTestingModule({
      providers: [PrismaService],
    }).compile();

    service = module.get<PrismaService>(PrismaService);
  });

  afterEach(async () => {
    await module.close();
    process.env['DATABASE_URL'] = originalUrl;
  });

  it('should be defined and expose the ORM', () => {
    expect(service).toBeDefined();
    expect(service.orm).toBeDefined();
  });

  it('connects on init and closes on destroy', async () => {
    await module.init();
    await module.close();

    await expect(service.orm.User.first()).rejects.toThrow(/closed/);
  });

  it('throws when DATABASE_URL is missing', async () => {
    delete process.env['DATABASE_URL'];
    await expect(
      Test.createTestingModule({ providers: [PrismaService] }).compile(),
    ).rejects.toThrow('DATABASE_URL is not set');
  });
});
