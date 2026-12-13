import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { configureApp } from './../src/app.setup.js';

describe('App (e2e)', () => {
  let app: INestApplication<App>;
  const env = { ...process.env };

  beforeAll(async () => {
    process.env['DATABASE_URL'] = ':memory:';
    process.env['JWT_SECRET'] = 'e2e-secret-'.padEnd(32, 'x');

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = configureApp(moduleFixture.createNestApplication());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    process.env = env;
  });

  it.each([
    ['GET', '/user'],
    ['GET', '/user/1'],
    ['PATCH', '/user/1'],
    ['DELETE', '/user/1'],
    ['GET', '/auth/me'],
    ['GET', '/auth/payload'],
    ['GET', '/questions'],
    ['POST', '/questions'],
    ['GET', '/questions/1'],
    ['PATCH', '/questions/1'],
    ['DELETE', '/questions/1'],
    ['GET', '/questions/1/answers'],
    ['POST', '/questions/1/answers'],
    ['GET', '/answers/1'],
    ['PATCH', '/answers/1'],
    ['DELETE', '/answers/1'],
  ])('%s %s requires a token', async (method, path) => {
    await request(app.getHttpServer())
      [method.toLowerCase() as 'get'](path)
      .expect(401);
  });

  it('validates the body of public routes', async () => {
    await request(app.getHttpServer())
      .post('/auth/signup')
      .send({ email: 'nope', password: 'short', role: 'admin' })
      .expect(400);
    await request(app.getHttpServer())
      .post('/auth/signin')
      .send({ email: 'a@b.com' })
      .expect(400);
  });

  it('answers unknown routes with 404', async () => {
    await request(app.getHttpServer()).get('/').expect(404);
  });
});
