import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import * as jwt from 'jsonwebtoken';
import { AppController } from '../src/app.controller';
import { AppService } from '../src/app.service';
import { RolesGuard } from '../src/auth/guards/roles.guard';
import { TokenGuard } from '../src/auth/guards/token.guard';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';

// NOTE: Disabled by default because sandboxed environments may disallow binding/listening.
// Set ENABLE_E2E=true and remove ".skip" below to run locally.
describe('Services API (e2e with mocked service)', () => {
  let app: INestApplication;
  const mockService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const makeToken = (overrides: Partial<{ role: string; permissions: string[] }> = {}) =>
    jwt.sign(
      {
        sub: 'tester',
        role: overrides.role ?? 'admin',
        permissions: overrides.permissions ?? ['services:read', 'services:write'],
      },
      process.env.JWT_SECRET || 'dev-secret',
    );

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        { provide: AppService, useValue: mockService },
        Reflector,
        { provide: APP_GUARD, useClass: TokenGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        {
          provide: ConfigService,
          useValue: {
            get: (key: string, def?: any) => {
              if (key === 'JWT_SECRET') return 'dev-secret';
              return def;
            },
          },
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const auth = () => ({ Authorization: `Bearer ${makeToken()}` });

  const server = () => app.getHttpAdapter().getInstance();

  it('creates a service', async () => {
    mockService.create.mockResolvedValue({ id: 1, name: 'svc', description: 'd', versions: [] });
    await request(server())
      .post('/services')
      .set(auth())
      .send({ name: 'svc', description: 'd', version: '1.0.0' })
      .expect(201)
      .expect(({ body }) => {
        expect(body.id).toBe(1);
        expect(mockService.create).toHaveBeenCalledWith('svc', 'd', '1.0.0');
      });
  });

  it('lists services with filters', async () => {
    mockService.findAll.mockResolvedValue({
      data: [{ id: 1 }],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, sortBy: 'id', order: 'ASC', filter: null },
    });
    await request(server())
      .get('/services?name=svc&exact_match=true')
      .set(auth())
      .expect(200)
      .expect(({ body }) => {
        expect(body.meta.total).toBe(1);
        expect(mockService.findAll).toHaveBeenCalledWith({ name: 'svc', exact_match: 'true' });
      });
  });

  it('lists services with combined filters', async () => {
    mockService.findAll.mockResolvedValue({
      data: [{ id: 2 }],
      meta: { total: 1, page: 1, limit: 5, totalPages: 1, sortBy: 'name', order: 'DESC', filter: null },
    });
    await request(server())
      .get('/services?name=Billing&exact_match=true&version=1.2&description=payments&page=1&limit=5&sortBy=name&order=DESC')
      .set(auth())
      .expect(200)
      .expect(() => {
        expect(mockService.findAll).toHaveBeenCalledWith({
          name: 'Billing',
          exact_match: 'true',
          version: '1.2',
          description: 'payments',
          page: '1',
          limit: '5',
          sortBy: 'name',
          order: 'DESC',
        });
      });
  });

  it('gets a service by id', async () => {
    mockService.findOne.mockResolvedValue({ id: 2 });
    await request(server())
      .get('/services/2')
      .set(auth())
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe(2);
        expect(mockService.findOne).toHaveBeenCalledWith(2);
      });
  });

  it('updates a service', async () => {
    mockService.update.mockResolvedValue({ id: 3, name: 'new' });
    await request(server())
      .patch('/services/3')
      .set(auth())
      .send({ name: 'new' })
      .expect(200)
      .expect(({ body }) => {
        expect(body.name).toBe('new');
        expect(mockService.update).toHaveBeenCalledWith(3, { name: 'new' });
      });
  });

  it('deletes a service', async () => {
    mockService.delete.mockResolvedValue({ id: 4 });
    await request(server())
      .delete('/services/4')
      .set(auth())
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe(4);
        expect(mockService.delete).toHaveBeenCalledWith(4);
      });
  });

  it('rejects without token', async () => {
    await request(server()).get('/services').expect(401);
  });

  it('rejects without permission', async () => {
    const token = makeToken({ permissions: [] });
    await request(server())
      .get('/services')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });

  it('fails validation on bad payload', async () => {
    await request(server())
      .post('/services')
      .set(auth())
      .send({ name: '', description: 123, version: null })
      .expect(400);
  });

  it('fails validation on bad id for update', async () => {
    const token = makeToken();
    await request(server())
      .patch('/services/not-a-number')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'ok' })
      .expect(400);
  });

  it('fails validation on bad id for delete', async () => {
    const token = makeToken();
    await request(server())
      .delete('/services/not-a-number')
      .set('Authorization', `Bearer ${token}`)
      .expect(400);
  });

  afterAll(async () => {
    await app.close();
  });
});
