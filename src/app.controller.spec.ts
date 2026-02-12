import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';

describe('AppController', () => {
  let controller: AppController;
  const serviceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [{ provide: AppService, useValue: serviceMock }],
    }).compile();

    controller = module.get<AppController>(AppController);
    jest.clearAllMocks();
  });

  it('creates a service', async () => {
    const dto: CreateServiceDto = { name: 'svc', description: 'desc', version: '1.0.0' };
    serviceMock.create.mockResolvedValue({ id: 1, ...dto });
    const res = await controller.createService(dto);
    expect(serviceMock.create).toHaveBeenCalledWith('svc', 'desc', '1.0.0');
    expect(res.id).toBe(1);
  });

  it('lists services with query', async () => {
    const meta = { total: 1, page: 1, limit: 10, totalPages: 1, sortBy: 'id', order: 'ASC', filter: null };
    serviceMock.findAll.mockResolvedValue({ data: [], meta });
    const res = await controller.listServices({ page: 1 });
    expect(serviceMock.findAll).toHaveBeenCalledWith({ page: 1 });
    expect(res.meta.total).toBe(1);
  });

  it('gets a single service', async () => {
    serviceMock.findOne.mockResolvedValue({ id: 2 });
    const res = await controller.getService(2);
    expect(serviceMock.findOne).toHaveBeenCalledWith(2);
    expect(res?.id).toBe(2);
  });

  it('updates a service', async () => {
    const dto: UpdateServiceDto = { name: 'new' };
    serviceMock.update.mockResolvedValue({ id: 3, name: 'new' });
    const res = await controller.updateService(3, dto);
    expect(serviceMock.update).toHaveBeenCalledWith(3, dto);
    expect(res?.name).toBe('new');
  });

  it('deletes a service', async () => {
    serviceMock.delete.mockResolvedValue({ id: 4 });
    const res = await controller.deleteService(4);
    expect(serviceMock.delete).toHaveBeenCalledWith(4);
    expect(res?.id).toBe(4);
  });
});
