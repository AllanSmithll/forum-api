import {
  ForbiddenException,
  INestApplication,
  NotFoundException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import {
  GUARDS_METADATA,
  HTTP_CODE_METADATA,
} from '@nestjs/common/constants.js';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthGuard } from '../auth/auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { updateUserSchema } from './dto/update-user.dto.js';
import { UserController } from './user.controller.js';
import { UserService } from './user.service.js';

describe('UserController', () => {
  let app: INestApplication;
  let controller: UserController;
  const me = { id: 2, email: 'me@b.com', name: null } as AuthUser;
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

    controller = module.get(UserController);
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

  it.each(['abc', '0', '-1', '1.5', '01', '%201', '1e3', '0x10', '9'.repeat(20)])(
    'rejects id %s with 400',
    async (id) => {
      await request(app.getHttpServer()).get(`/user/${id}`).expect(400);
      expect(service.findUser).not.toHaveBeenCalled();
    },
  );

  it('POST /user no longer exists (signup is POST /auth/signup)', async () => {
    await request(app.getHttpServer())
      .post('/user')
      .send({ email: 'a@b.com', password: 'password1' })
      .expect(404);
  });

  it.each([
    ['an invalid email', { email: 'nope' }],
    ['an empty body', {}],
    ['an unknown field', { name: 'New', role: 'admin' }],
  ])('PATCH /user/:id rejects %s with 400', async (_, body) => {
    await request(app.getHttpServer()).patch('/user/2').send(body).expect(400);
    expect(service.updateUser).not.toHaveBeenCalled();
  });

  it('the update schema normalizes the email', () => {
    expect(updateUserSchema.parse({ email: ' New@B.COM ' })).toEqual({
      email: 'new@b.com',
    });
  });

  it('update changes the signed-in user', async () => {
    service.updateUser.mockResolvedValue({ id: 2, name: 'New' });

    await expect(controller.update(me, 2, { name: 'New' })).resolves.toEqual({
      id: 2,
      name: 'New',
    });
    expect(service.updateUser).toHaveBeenCalledWith(2, { name: 'New' });
  });

  it('remove deletes the signed-in user', async () => {
    await controller.remove(me, 2);

    expect(service.deleteUser).toHaveBeenCalledWith(2);
  });

  it('refuses to update or delete another user with 403', () => {
    expect(() => controller.update(me, 3, { name: 'X' })).toThrow(
      ForbiddenException,
    );
    expect(() => controller.remove(me, 3)).toThrow(ForbiddenException);
    expect(service.updateUser).not.toHaveBeenCalled();
    expect(service.deleteUser).not.toHaveBeenCalled();
  });

  it('DELETE /user/:id returns 204 with no body', () => {
    const remove = Object.getOwnPropertyDescriptor(
      UserController.prototype,
      'remove',
    )?.value as object;

    expect(Reflect.getMetadata(HTTP_CODE_METADATA, remove)).toBe(204);
  });
});
