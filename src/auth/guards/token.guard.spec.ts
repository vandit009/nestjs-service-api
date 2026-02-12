import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import * as jwt from 'jsonwebtoken';
import { TokenGuard } from './token.guard';

describe('TokenGuard', () => {
  const reflector = {
    getAllAndOverride: jest.fn(),
  } as unknown as Reflector;

  const config = {
    get: jest.fn((key: string, def?: any) => {
      if (key === 'JWT_SECRET') return 'test-secret';
      return def;
    }),
  } as unknown as ConfigService;

  const guard = new TokenGuard(reflector, config);

  const mockContext = (headers: Record<string, string | undefined>) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          headers,
        }),
      }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as any);

  beforeEach(() => {
    jest.clearAllMocks();
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(false);
  });

  it('allows public routes without token', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValue(true);
    const ctx = mockContext({});
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws when token missing', () => {
    const ctx = mockContext({});
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });

  it('accepts valid token and attaches user', () => {
    const token = jwt.sign({ sub: 'u' }, 'test-secret');
    const req: any = { headers: { authorization: `Bearer ${token}` } };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as any;

    const res = guard.canActivate(ctx);
    expect(res).toBe(true);
    expect(req.user.sub).toBe('u');
  });

  it('rejects invalid token', () => {
    const req: any = { headers: { authorization: `Bearer bad` } };
    const ctx = {
      switchToHttp: () => ({ getRequest: () => req }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as any;
    expect(() => guard.canActivate(ctx)).toThrow(UnauthorizedException);
  });
});
