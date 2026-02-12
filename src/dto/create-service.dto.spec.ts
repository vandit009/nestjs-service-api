import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateServiceDto } from './create-service.dto';

describe('CreateServiceDto validation', () => {
  it('fails when required fields missing', async () => {
    const dto = plainToInstance(CreateServiceDto, {});
    const errors = await validate(dto);
    expect(errors).toHaveLength(3);
    const props = errors.map((e) => e.property).sort();
    expect(props).toEqual(['description', 'name', 'version']);
  });

  it('enforces max length on name and version', async () => {
    const long = 'a'.repeat(260);
    const dto = plainToInstance(CreateServiceDto, {
      name: long,
      description: 'desc',
      version: long,
    });
    const errors = await validate(dto);
    const nameError = errors.find((e) => e.property === 'name');
    const versionError = errors.find((e) => e.property === 'version');
    expect(nameError).toBeDefined();
    expect(versionError).toBeDefined();
  });

  it('passes with valid data', async () => {
    const dto = plainToInstance(CreateServiceDto, {
      name: 'svc',
      description: 'desc',
      version: '1.0.0',
    });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
