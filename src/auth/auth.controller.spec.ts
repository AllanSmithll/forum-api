import {
  ConflictException,
  INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';

describe('AuthController', () => {
  let app: INestApplication;
  const authService = { signup: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /auth/signup creates a user', async () => {
    authService.signup.mockResolvedValue({ id: 1, email: 'a@b.com' });
    const body = { email: 'a@b.com', password: 'password1', name: 'Ann' };

    await request(app.getHttpServer())
      .post('/auth/signup')
      .send(body)
      .expect(201, { id: 1, email: 'a@b.com' });
    expect(authService.signup).toHaveBeenCalledWith(body);
  });

  it('POST /auth/signup accepts a 72-byte password', async () => {
    authService.signup.mockResolvedValue({ id: 1 });

    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({ email: 'a@b.com', password: 'a'.repeat(72) })
      .expect(201);
  });

  it('POST /auth/signup returns 409 when the email is taken', async () => {
    authService.signup.mockRejectedValue(new ConflictException());

    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({ email: 'a@b.com', password: 'password1' })
      .expect(409);
  });

  it.each([
    ['missing email', { password: 'password1' }],
    ['invalid email', { email: 'nope', password: 'password1' }],
    ['short password', { email: 'a@b.com', password: 'short' }],
    ['password over 72 bytes', { email: 'a@b.com', password: 'a'.repeat(73) }],
    ['multibyte password over 72 bytes', { email: 'a@b.com', password: 'é'.repeat(37) }],
    ['empty name', { email: 'a@b.com', password: 'password1', name: '  ' }],
  ])('POST /auth/signup rejects %s with 400', async (_, body) => {
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send(body)
      .expect(400);
    expect(authService.signup).not.toHaveBeenCalled();
  });
});
