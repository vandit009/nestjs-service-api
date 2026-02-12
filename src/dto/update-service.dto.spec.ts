import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdateServiceDto } from './update-service.dto';

describe('UpdateServiceDto validation', () => {
  it('accepts empty payload (all optional)', async () => {
    const dto = plainToInstance(UpdateServiceDto, {});
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('enforces max length when provided', async () => {
    const long = 'a'.repeat(260);
    const dto = plainToInstance(UpdateServiceDto, { name: long, version: long });
    const errors = await validate(dto);
    const nameError = errors.find((e) => e.property === 'name');
    const versionError = errors.find((e) => e.property === 'version');
    expect(nameError).toBeDefined();
    expect(versionError).toBeDefined();
  });

  it('passes with valid partial data', async () => {
    const dto = plainToInstance(UpdateServiceDto, { name: 'ok', description: 'd' });
    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });
});
