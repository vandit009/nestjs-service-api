import { Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Service } from './service.entity';

@Entity({ name: 'version' })
export class Version {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  version: string;

  @Column({ type: 'text' })
  @Index({ fulltext: true })
  description: string;

  @ManyToOne(() => Service, (service) => service.versions)
  service: Service;
}
