import { ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  const reflector = {
    getAllAndOverride: jest.fn(),
  } as unknown as Reflector;

  const guard = new RolesGuard(reflector);

  const ctxWithUser = (user: any, roles: string[] | undefined, perms: string[] | undefined) => {
    (reflector.getAllAndOverride as jest.Mock)
      .mockReturnValueOnce(roles)
      .mockReturnValueOnce(perms);
    return {
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as any;
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('passes when no roles/perms required', () => {
    (reflector.getAllAndOverride as jest.Mock).mockReturnValueOnce(undefined).mockReturnValueOnce(undefined);
    const ctx = {
      switchToHttp: () => ({ getRequest: () => ({ user: {} }) }),
      getHandler: () => ({}),
      getClass: () => ({}),
    } as any;
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('requires role match', () => {
    const ctx = ctxWithUser({ role: 'admin', permissions: [] }, ['admin'], undefined);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws when role missing', () => {
    const ctx = ctxWithUser({ role: 'user', permissions: [] }, ['admin'], undefined);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('requires permissions match', () => {
    const ctx = ctxWithUser({ role: 'admin', permissions: ['a', 'b'] }, undefined, ['a']);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws when permission missing', () => {
    const ctx = ctxWithUser({ role: 'admin', permissions: ['a'] }, undefined, ['b']);
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
