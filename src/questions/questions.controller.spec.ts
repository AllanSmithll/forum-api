import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { QuestionsController } from './questions.controller.js';
import { QuestionsService } from './questions.service.js';

describe('QuestionsController', () => {
  let app: INestApplication;
  let controller: QuestionsController;
  const user = { id: 1, email: 'a@b.com', name: null } as AuthUser;
  const service = {
    listQuestions: vi.fn(),
    getQuestion: vi.fn(),
    createQuestion: vi.fn(),
    updateQuestion: vi.fn(),
    deleteQuestion: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [QuestionsController],
      providers: [{ provide: QuestionsService, useValue: service }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(QuestionsController);
    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('protects every route with AuthGuard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, QuestionsController)).toEqual([AuthGuard]);
  });

  it('GET /questions lists questions', async () => {
    service.listQuestions.mockResolvedValue([{ id: 1 }]);

    await request(app.getHttpServer()).get('/questions').expect(200, [{ id: 1 }]);
  });

  it('GET /questions/:id passes a numeric id', async () => {
    service.getQuestion.mockResolvedValue({ id: 3 });

    await request(app.getHttpServer()).get('/questions/3').expect(200, { id: 3 });
    expect(service.getQuestion).toHaveBeenCalledWith(3);
  });

  it('rejects an invalid id with 400', async () => {
    await request(app.getHttpServer()).get('/questions/abc').expect(400);
    expect(service.getQuestion).not.toHaveBeenCalled();
  });

  it.each([
    ['missing title', { body: 'B' }],
    ['blank title', { title: '   ', body: 'B' }],
    ['missing body', { title: 'T' }],
    ['title over 200 chars', { title: 'a'.repeat(201), body: 'B' }],
    ['an unknown field', { title: 'T', body: 'B', userId: 2 }],
    ['an array', [{ title: 'T', body: 'B' }]],
  ])('POST /questions rejects %s with 400', async (_, body) => {
    await request(app.getHttpServer()).post('/questions').send(body).expect(400);
    expect(service.createQuestion).not.toHaveBeenCalled();
  });

  it.each([
    ['an empty title', { title: '' }],
    ['an empty body', {}],
    ['a null title', { title: null }],
    ['an unknown field', { title: 'T', userId: 2 }],
  ])('PATCH /questions/:id rejects %s with 400', async (_, body) => {
    await request(app.getHttpServer())
      .patch('/questions/2')
      .send(body)
      .expect(400);
    expect(service.updateQuestion).not.toHaveBeenCalled();
  });

  it('rejects an id with spaces or leading zeros with 400', async () => {
    await request(app.getHttpServer()).get('/questions/%201').expect(400);
    await request(app.getHttpServer()).get('/questions/01').expect(400);
    expect(service.getQuestion).not.toHaveBeenCalled();
  });

  it('create uses the signed-in user as author', async () => {
    service.createQuestion.mockResolvedValue({ id: 1 });

    await controller.create(user, { title: 'T', body: 'B' });

    expect(service.createQuestion).toHaveBeenCalledWith(1, { title: 'T', body: 'B' });
  });

  it('update and remove pass the signed-in user id', async () => {
    await controller.update(user, 2, { title: 'New' });
    await controller.remove(user, 2);

    expect(service.updateQuestion).toHaveBeenCalledWith(2, 1, { title: 'New' });
    expect(service.deleteQuestion).toHaveBeenCalledWith(2, 1);
  });
});
