import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { AnswersController } from './answers.controller.js';
import { AnswersService } from './answers.service.js';

describe('AnswersController', () => {
  let app: INestApplication;
  let controller: AnswersController;
  const user = { id: 1, email: 'a@b.com', name: null } as AuthUser;
  const service = {
    listAnswers: vi.fn(),
    getAnswer: vi.fn(),
    createAnswer: vi.fn(),
    updateAnswer: vi.fn(),
    deleteAnswer: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [AnswersController],
      providers: [{ provide: AnswersService, useValue: service }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(AnswersController);
    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('protects every route with AuthGuard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, AnswersController)).toEqual([AuthGuard]);
  });

  it('GET /questions/:questionId/answers lists answers of the question', async () => {
    service.listAnswers.mockResolvedValue([{ id: 1 }]);

    await request(app.getHttpServer())
      .get('/questions/5/answers')
      .expect(200, [{ id: 1 }]);
    expect(service.listAnswers).toHaveBeenCalledWith(5);
  });

  it('GET /answers/:id passes a numeric id', async () => {
    service.getAnswer.mockResolvedValue({ id: 3 });

    await request(app.getHttpServer()).get('/answers/3').expect(200, { id: 3 });
    expect(service.getAnswer).toHaveBeenCalledWith(3);
  });

  it.each(['/answers/abc', '/questions/abc/answers'])('rejects an invalid id in %s with 400', async (path) => {
    await request(app.getHttpServer()).get(path).expect(400);
  });

  it.each([
    ['missing body', {}],
    ['blank body', { body: '   ' }],
    ['body over 10000 chars', { body: 'a'.repeat(10_001) }],
    ['an unknown field', { body: 'B', questionId: 9 }],
  ])('POST /questions/:questionId/answers rejects %s with 400', async (_, body) => {
    await request(app.getHttpServer()).post('/questions/5/answers').send(body).expect(400);
    expect(service.createAnswer).not.toHaveBeenCalled();
  });

  it.each([
    ['an empty body', {}],
    ['a blank body', { body: ' ' }],
    ['an unknown field', { body: 'B', userId: 2 }],
  ])('PATCH /answers/:id rejects %s with 400', async (_, body) => {
    await request(app.getHttpServer()).patch('/answers/9').send(body).expect(400);
    expect(service.updateAnswer).not.toHaveBeenCalled();
  });

  it('create uses the question id and the signed-in user as author', async () => {
    await controller.create(user, 5, { body: 'B' });

    expect(service.createAnswer).toHaveBeenCalledWith(5, 1, { body: 'B' });
  });

  it('update and remove pass the signed-in user id', async () => {
    await controller.update(user, 9, { body: 'New' });
    await controller.remove(user, 9);

    expect(service.updateAnswer).toHaveBeenCalledWith(9, 1, { body: 'New' });
    expect(service.deleteAnswer).toHaveBeenCalledWith(9, 1);
  });
});
