import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Raw, Repository } from 'typeorm';
import { Service } from './entities/service.entity';
import { Version } from './entities/version.entity';
import type { ServiceQueryParams } from './types/types';
import type { UpdateServiceDto } from './dto/update-service.dto';

@Injectable()
export class AppService {
  constructor(
    @InjectRepository(Service)
    private readonly services: Repository<Service>,
  ) {}

  async create(name: string, description: string, version: string): Promise<Service> {
    try {
      const service = new Service();
      service.name = name;

      const versionEntity = new Version();
      versionEntity.version = version;
      versionEntity.description = description;

      service.versions = [versionEntity];

      await this.services.save(service);
      return service;
    } catch (error: any) {
      // Postgres unique violation
      if (error?.code === '23505') {
        throw new ConflictException('Service name already exists');
      }
      throw error;
    }
  }

  async findAll(query: ServiceQueryParams) {
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 10);
    const sortBy = (query.sortBy ?? 'id') as 'id' | 'name';
    const order = (query.order ?? 'ASC') as 'ASC' | 'DESC';

    const where: any = {};
    const name = query.name?.trim();
    console.log(query.exact_match, 'Exact match flag');
    if (name) {
      if (query.exact_match === 'true') {
        console.log('Exact match for name:', name);
        where.name = name;
      } else {
        // partial match only
        console.log('Partial match for name:', name);
        where.name = ILike(`%${name}%`);
      }
    }

    
    if (query.version?.trim() || query.description?.trim()) {
      where.versions = {};
      if (query.version?.trim()) {
        where.versions.version = ILike(`%${query.version.trim()}%`);
      }
      if (query.description?.trim()) {
        const desc = query.description.trim();
        // Use PostgreSQL full-text search on description
        where.versions.description = Raw(
          (alias) => `to_tsvector('english', ${alias}) @@ plainto_tsquery(:desc)`,
          { desc },
        );
      }
    }
    console.log('Service query parameters:', where);
    const [data, total] = await this.services.findAndCount({
      where,
      relations: ['versions'],
      order: { [sortBy]: order },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        sortBy,
        order,
        filter: {
          name: query.name ?? null,
          version: query.version ?? null,
          description: query.description ?? null,
          exact_match: query.exact_match ?? null,
        },
      },
    };
  }

  async findOne(id: number): Promise<Service | null> {
    const service = await this.services.findOne({ where: { id }, relations: ['versions'] });
    if (!service) throw new NotFoundException(`Service ${id} not found`);
    return service;
  }

  async delete(id: number): Promise<Service | null> {
    const service = await this.services.findOne({ where: { id }, relations: ['versions'] });
    if (!service) {
      throw new NotFoundException(`Service ${id} not found`);
    }
    await this.services.remove(service);
    return service;
  }

  async update(id: number, payload: UpdateServiceDto): Promise<Service | null> {
    const service = await this.services.findOne({ where: { id }, relations: ['versions'] });
    if (!service) throw new NotFoundException(`Service ${id} not found`);

    if (payload.name && payload.name !== service.name) {
      service.name = payload.name;
    }

    if (payload.version) {
      const existing = service.versions?.find(
        (v) => v.version.toLowerCase() === payload.version!.toLowerCase(),
      );

      if (existing) {
        existing.description = payload.description ?? existing.description ?? '';
      } else {
        const versions = service.versions ? [...service.versions] : [];
        const versionEntity = new Version();
        versionEntity.version = payload.version;
        versionEntity.description = payload.description ?? '';
        versions.push(versionEntity);
        service.versions = versions;
      }
    }
    console.log('Updated service entity before save:', service);
    try {
      await this.services.save(service);
      return service;
    } catch (error: any) {
      if (error?.code === '23505') {
        throw new ConflictException('Service name already exists');
      }
      throw error;
    }
  }
}
