import {
  ConflictException,
  Controller,
  Get,
  INestApplication,
  StandardSchemaValidationPipe,
  UseGuards,
} from '@nestjs/common';
import { AuthenticationModule } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { hashPassword } from '../user/password.js';
import { UserService } from '../user/user.service.js';
import { AuthController } from './auth.controller.js';
import { AuthGuard } from './auth.guard.js';
import { AuthService } from './auth.service.js';
import { JwtAuthProvider } from './jwt-auth.provider.js';

@Controller('protected')
@UseGuards(AuthGuard)
class ProtectedController {
  @Get()
  get() {
    return { ok: true };
  }
}

describe('AuthController', () => {
  let app: INestApplication;
  let passwordHash: string;
  const user = { id: 1, email: 'a@b.com', name: 'Ann' };
  const userService = {
    createUser: vi.fn(),
    findCredentials: vi.fn(),
    findUserOrNull: vi.fn(),
  };

  beforeAll(async () => {
    passwordHash = await hashPassword('password1');
  });

  beforeEach(async () => {
    vi.resetAllMocks();
    userService.findCredentials.mockImplementation(async (email: string) =>
      email === user.email ? { id: user.id, password: passwordHash } : null,
    );
    userService.findUserOrNull.mockImplementation(async (id: number) =>
      id === user.id ? user : null,
    );

    const module = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          globalGuard: false,
          accessToken: { key: 'test-secret-'.padEnd(32, 'x'), ttl: '15m' },
          refreshToken: false,
        }),
      ],
      controllers: [AuthController, ProtectedController],
      providers: [
        AuthService,
        JwtAuthProvider,
        { provide: UserService, useValue: userService },
      ],
    }).compile();

    app = module.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const signin = (body: object) =>
    request(app.getHttpServer()).post('/auth/signin').send(body);

  async function token() {
    const res = await signin({ email: 'a@b.com', password: 'password1' }).expect(200);
    return res.body.accessToken as string;
  }

  describe('POST /auth/signup', () => {
    it('is public and creates a user', async () => {
      userService.createUser.mockResolvedValue({ id: 2, email: 'n@b.com' });
      const body = { email: 'n@b.com', password: 'password1', name: 'Ann' };

      await request(app.getHttpServer())
        .post('/auth/signup')
        .send(body)
        .expect(201, { id: 2, email: 'n@b.com' });
      expect(userService.createUser).toHaveBeenCalledWith(body);
    });

    it('normalizes the email and trims the name, but keeps the password as sent', async () => {
      userService.createUser.mockResolvedValue({ id: 2 });

      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({ email: '  New@B.COM ', password: ' pass word1 ', name: '  Ann  ' })
        .expect(201);
      expect(userService.createUser).toHaveBeenCalledWith({
        email: 'new@b.com',
        password: ' pass word1 ',
        name: 'Ann',
      });
    });

    it('accepts a 72-byte password', async () => {
      userService.createUser.mockResolvedValue({ id: 2 });

      await request(app.getHttpServer())
        .post('/auth/signup')
        .send({ email: 'n@b.com', password: 'a'.repeat(72) })
        .expect(201);
    });

    it('returns 409 when the email is taken', async () => {
      userService.createUser.mockRejectedValue(new ConflictException());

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
      ['name over 100 chars', { email: 'a@b.com', password: 'password1', name: 'a'.repeat(101) }],
      ['email over 254 chars', { email: `${'a'.repeat(250)}@b.com`, password: 'password1' }],
      ['an unknown field', { email: 'a@b.com', password: 'password1', role: 'admin' }],
    ])('rejects %s with 400', async (_, body) => {
      await request(app.getHttpServer()).post('/auth/signup').send(body).expect(400);
      expect(userService.createUser).not.toHaveBeenCalled();
    });
  });

  describe('POST /auth/signin', () => {
    it('is public and returns a 15-minute access token', async () => {
      const res = await signin({ email: 'a@b.com', password: 'password1' }).expect(200);

      expect(res.body).toEqual({ accessToken: expect.any(String), expiresIn: 900 });
      expect(res.body).not.toHaveProperty('refreshToken');
    });

    it('normalizes the email before looking the user up', async () => {
      await signin({ email: '  A@B.COM ', password: 'password1' }).expect(200);

      expect(userService.findCredentials).toHaveBeenCalledWith('a@b.com');
    });

    it.each([
      ['a wrong password', { email: 'a@b.com', password: 'wrong' }],
      ['an unknown email', { email: 'ghost@b.com', password: 'password1' }],
    ])('returns the same 401 for %s', async (_, body) => {
      const res = await signin(body).expect(401);

      expect(res.body.message).toBe('Invalid email or password');
    });

    it.each([
      ['missing password', { email: 'a@b.com' }],
      ['empty password', { email: 'a@b.com', password: '' }],
      ['invalid email', { email: 'nope', password: 'password1' }],
      ['password over 72 bytes', { email: 'a@b.com', password: 'a'.repeat(73) }],
      ['an unknown field', { email: 'a@b.com', password: 'password1', remember: true }],
    ])('rejects %s with 400', async (_, body) => {
      await signin(body).expect(400);
      expect(userService.findCredentials).not.toHaveBeenCalled();
    });
  });

  describe('protected routes', () => {
    it('GET /auth/me returns the signed-in user', async () => {
      await request(app.getHttpServer())
        .get('/auth/me')
        .set('Authorization', `Bearer ${await token()}`)
        .expect(200, user);
    });

    it('GET /auth/payload returns the verified JWT payload', async () => {
      const res = await request(app.getHttpServer())
        .get('/auth/payload')
        .set('Authorization', `Bearer ${await token()}`)
        .expect(200);

      expect(res.body).toEqual({
        sub: '1',
        amr: ['pwd'],
        jti: expect.any(String),
        iat: expect.any(Number),
        exp: expect.any(Number),
      });
      expect(res.body.exp - res.body.iat).toBe(900);
    });

    it('GET /auth/payload requires a token', async () => {
      await request(app.getHttpServer()).get('/auth/payload').expect(401);
    });

    it('rejects a request without a token', async () => {
      await request(app.getHttpServer()).get('/auth/me').expect(401);
      await request(app.getHttpServer()).get('/protected').expect(401);
    });

    it('rejects a malformed token', async () => {
      await request(app.getHttpServer())
        .get('/protected')
        .set('Authorization', 'Bearer abc.def.ghi')
        .expect(401);
    });

    it('rejects the token of a user that no longer exists', async () => {
      const t = await token();
      userService.findUserOrNull.mockResolvedValue(null);

      await request(app.getHttpServer())
        .get('/protected')
        .set('Authorization', `Bearer ${t}`)
        .expect(401);
    });

    it('lets a guarded route through with a valid token', async () => {
      await request(app.getHttpServer())
        .get('/protected')
        .set('Authorization', `Bearer ${await token()}`)
        .expect(200, { ok: true });
    });
  });
});
