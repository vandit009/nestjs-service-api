import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppService } from './app.service';
import { Service } from './entities/service.entity';
import { Version } from './entities/version.entity';

type MockRepo = Partial<Record<keyof Repository<Service>, jest.Mock>>;

const createRepo = (): MockRepo => ({
  save: jest.fn(),
  findAndCount: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
});

describe('AppService', () => {
  let service: AppService;
  let repo: MockRepo;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: getRepositoryToken(Service), useValue: createRepo() },
      ],
    }).compile();

    service = module.get(AppService);
    repo = module.get(getRepositoryToken(Service));
    jest.clearAllMocks();
  });

  it('creates service with initial version', async () => {
    repo.save!.mockImplementation(async (s: Service) => s);
    const created = await service.create('svc', 'desc', '1.0.0');
    expect(repo.save).toHaveBeenCalled();
    expect(created.name).toBe('svc');
    expect(created.versions?.[0].version).toBe('1.0.0');
    expect(created.versions?.[0].description).toBe('desc');
  });

  it('finds all with pagination/filter/sort including version/description', async () => {
    repo.findAndCount!.mockResolvedValue([[{ id: 1 }], 1]);
    const res = await service.findAll({
      page: 2,
      limit: 5,
      sortBy: 'name',
      order: 'DESC',
      name: 'api',
      exact_match: false,
      version: '1.0',
      description: 'stable',
    });
    expect(repo.findAndCount).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        name: expect.anything(),
        versions: expect.objectContaining({}),
      }),
    }));
    expect(res.meta.page).toBe(2);
    expect(res.meta.totalPages).toBe(1);
    expect(res.meta.filter).toEqual({
      name: 'api',
      version: '1.0',
      description: 'stable',
      exact_match: false,
    });
  });

  it('findOne returns null when missing', async () => {
    repo.findOne!.mockResolvedValue(null);
    await expect(service.findOne(123)).rejects.toMatchObject({ status: 404 });
  });

  it('updates existing version description instead of adding new', async () => {
    const existingVersion = Object.assign(new Version(), { version: '1.0.0', description: 'old' });
    const existingService = Object.assign(new Service(), { id: 1, name: 'svc', versions: [existingVersion] });
    repo.findOne!.mockResolvedValue(existingService);
    repo.save!.mockImplementation(async (s: Service) => s);

    const updated = await service.update(1, { version: '1.0.0', description: 'new' });

    expect(repo.findOne).toHaveBeenCalledWith({ where: { id: 1 }, relations: ['versions'] });
    expect(repo.save).toHaveBeenCalled();
    expect(updated?.versions?.length).toBe(1);
    expect(updated?.versions?.[0].description).toBe('new');
  });

  it('adds new version when not existing', async () => {
    const existingService = Object.assign(new Service(), { id: 1, name: 'svc', versions: [] as Version[] });
    repo.findOne!.mockResolvedValue(existingService);
    repo.save!.mockImplementation(async (s: Service) => s);

    const updated = await service.update(1, { version: '2.0.0', description: 'next' });

    expect(updated?.versions?.length).toBe(1);
    expect(updated?.versions?.[0].version).toBe('2.0.0');
  });

  it('keeps same name without triggering conflict', async () => {
    const existingService = Object.assign(new Service(), { id: 1, name: 'svc', versions: [] as Version[] });
    repo.findOne!.mockResolvedValue(existingService);
    repo.save!.mockImplementation(async (s: Service) => s);

    const updated = await service.update(1, { name: 'svc', version: '1.1.0', description: 'd' });

    expect(repo.save).toHaveBeenCalled();
    expect(updated?.name).toBe('svc');
    expect(updated?.versions?.[0].version).toBe('1.1.0');
  });

  it('throws conflict on duplicate name create', async () => {
    const error = new Error('dup') as any;
    error.code = '23505';
    repo.save!.mockRejectedValue(error);
    await expect(service.create('svc', 'd', '1.0.0')).rejects.toMatchObject({ status: 409 });
  });

  it('throws conflict on duplicate name update', async () => {
    const existingService = Object.assign(new Service(), { id: 1, name: 'svc', versions: [] as Version[] });
    repo.findOne!.mockResolvedValue(existingService);
    const error = new Error('dup') as any;
    error.code = '23505';
    repo.save!.mockRejectedValue(error);

    await expect(service.update(1, { name: 'other' })).rejects.toMatchObject({ status: 409 });
  });

  it('throws not found on update when service missing', async () => {
    repo.findOne!.mockResolvedValue(null);
    await expect(service.update(99, { name: 'x' })).rejects.toMatchObject({ status: 404 });
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('deletes existing service', async () => {
    const existingService = Object.assign(new Service(), { id: 10 });
    repo.findOne!.mockResolvedValue(existingService);
    repo.remove!.mockResolvedValue(existingService);
    const deleted = await service.delete(10);
    expect(repo.remove).toHaveBeenCalledWith(existingService);
    expect(deleted?.id).toBe(10);
  });

  it('delete throws not found if not found', async () => {
    repo.findOne!.mockResolvedValue(null);
    await expect(service.delete(10)).rejects.toMatchObject({ status: 404 });
    expect(repo.remove).not.toHaveBeenCalled();
  });
});
