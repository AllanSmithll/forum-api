import {
  INestApplication,
  NotFoundException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { GUARDS_METADATA } from '@nestjs/common/constants.js';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/auth.guard.js';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';

describe('UserController', () => {
  let app: INestApplication;
  const service = {
    listUsers: vi.fn(),
    findUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn(),
  };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [UserController],
      providers: [{ provide: UserService, useValue: service }],
    })
      .overrideGuard(AuthGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('protects every route with AuthGuard', () => {
    expect(Reflect.getMetadata(GUARDS_METADATA, UserController)).toEqual([AuthGuard]);
  });

  it('GET /user lists users', async () => {
    service.listUsers.mockResolvedValue([{ id: 1 }]);

    await request(app.getHttpServer()).get('/user').expect(200, [{ id: 1 }]);
  });

  it('GET /user/:id passes a numeric id', async () => {
    service.findUser.mockResolvedValue({ id: 3 });

    await request(app.getHttpServer()).get('/user/3').expect(200, { id: 3 });
    expect(service.findUser).toHaveBeenCalledWith(3);
  });

  it('GET /user/:id returns 404 from the service', async () => {
    service.findUser.mockRejectedValue(new NotFoundException());

    await request(app.getHttpServer()).get('/user/3').expect(404);
  });

  it.each(['abc', '0', '-1', '1.5'])('rejects id %s with 400', async (id) => {
    await request(app.getHttpServer()).get(`/user/${id}`).expect(400);
    expect(service.findUser).not.toHaveBeenCalled();
  });

  it('POST /user no longer exists (signup is POST /auth/signup)', async () => {
    await request(app.getHttpServer())
      .post('/user')
      .send({ email: 'a@b.com', password: 'password1' })
      .expect(404);
  });

  it('PATCH /user/:id updates with a partial body', async () => {
    service.updateUser.mockResolvedValue({ id: 2, name: 'New' });

    await request(app.getHttpServer())
      .patch('/user/2')
      .send({ name: 'New' })
      .expect(200, { id: 2, name: 'New' });
    expect(service.updateUser).toHaveBeenCalledWith(2, { name: 'New' });
  });

  it('PATCH /user/:id normalizes the email', async () => {
    service.updateUser.mockResolvedValue({ id: 2 });

    await request(app.getHttpServer())
      .patch('/user/2')
      .send({ email: ' New@B.COM ' })
      .expect(200);
    expect(service.updateUser).toHaveBeenCalledWith(2, { email: 'new@b.com' });
  });

  it('PATCH /user/:id validates the fields it gets', async () => {
    await request(app.getHttpServer())
      .patch('/user/2')
      .send({ email: 'nope' })
      .expect(400);
    expect(service.updateUser).not.toHaveBeenCalled();
  });

  it('DELETE /user/:id returns 204', async () => {
    service.deleteUser.mockResolvedValue(undefined);

    await request(app.getHttpServer()).delete('/user/2').expect(204);
    expect(service.deleteUser).toHaveBeenCalledWith(2);
  });
});
