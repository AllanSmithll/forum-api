import { CurrentSession } from '@nestjs/authentication';

export const JwtPayload = (): ParameterDecorator => CurrentSession();
