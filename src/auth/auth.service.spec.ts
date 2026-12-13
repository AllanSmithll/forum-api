import { Test } from '@nestjs/testing';
import { UserService } from '../user/user.service.js';
import { AuthService } from './auth.service.js';

describe('AuthService', () => {
  let service: AuthService;
  const userService = { createUser: vi.fn() };

  beforeEach(async () => {
    vi.resetAllMocks();
    const module = await Test.createTestingModule({
      providers: [AuthService, { provide: UserService, useValue: userService }],
    }).compile();

    service = module.get(AuthService);
  });

  it('signup creates the user through UserService', async () => {
    userService.createUser.mockResolvedValue({ id: 1 });
    const input = { email: 'a@b.com', password: 'password1' };

    await expect(service.signup(input)).resolves.toEqual({ id: 1 });
    expect(userService.createUser).toHaveBeenCalledWith(input);
  });
});
