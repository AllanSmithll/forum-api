import { Injectable } from '@nestjs/common';
import { AuthenticationGuard } from '@nestjs/authentication';

@Injectable()
export class AuthGuard extends AuthenticationGuard {}
