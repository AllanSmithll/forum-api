import { UnauthorizedException } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import * as password from '../user/password.js';
import { UserService } from '../user/user.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  const userService = { createUser: vi.fn(), findCredentials: vi.fn() };
  const tokenService = { issue: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
    const module = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: userService },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();

    service = module.get(AuthService);
  });

  it('signup creates the user through UserService', async () => {
    userService.createUser.mockResolvedValue({ id: 1 });
    const input = { email: 'a@b.com', password: 'password1' };

    await expect(service.signup(input)).resolves.toEqual({ id: 1 });
    expect(userService.createUser).toHaveBeenCalledWith(input);
  });

  describe('signin', () => {
    it('issues a token for the user id when the password matches', async () => {
      userService.findCredentials.mockResolvedValue({
        id: 7,
        password: await password.hashPassword('password1'),
      });
      tokenService.issue.mockResolvedValue({ accessToken: 't', expiresIn: 900 });

      await expect(
        service.signin({ email: 'a@b.com', password: 'password1' }),
      ).resolves.toEqual({ accessToken: 't', expiresIn: 900 });
      expect(tokenService.issue).toHaveBeenCalledWith('7', {
        method: 'password',
        claims: { amr: ['pwd'] },
      });
    });

    it('throws 401 on a wrong password', async () => {
      userService.findCredentials.mockResolvedValue({
        id: 7,
        password: await password.hashPassword('password1'),
      });

      await expect(
        service.signin({ email: 'a@b.com', password: 'wrong' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(tokenService.issue).not.toHaveBeenCalled();
    });

    it('still checks a password against the dummy hash when the email is unknown', async () => {
      userService.findCredentials.mockResolvedValue(null);
      const verify = vi.spyOn(password, 'verifyPassword');

      await expect(
        service.signin({ email: 'ghost@b.com', password: 'password1' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
      expect(verify).toHaveBeenCalledWith('password1', password.DUMMY_PASSWORD_HASH);
      expect(tokenService.issue).not.toHaveBeenCalled();
    });
  });
});
