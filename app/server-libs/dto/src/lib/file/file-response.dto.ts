import { ApiProperty } from '@nestjs/swagger';
import { FILE_PROVIDERS } from '@org/types';

import type { FileEntity } from '@org/types';

export class FileResponseDto implements FileEntity {
  @ApiProperty({ description: 'Идентификатор файла' })
  id: string;

  @ApiProperty({
    description: 'Ссылка на файл',
    example: '/api/files/0194f3f7-6a0a-7c4e-9f1e-7f22f1f5c001/content',
  })
  url: string;

  @ApiProperty({
    description: 'Хранилище файла',
    enum: FILE_PROVIDERS,
    example: 'LOCAL',
  })
  provider: (typeof FILE_PROVIDERS)[number];

  @ApiProperty({ description: 'MIME-тип файла', example: 'image/png' })
  mimeType: string;

  @ApiProperty({ description: 'Размер файла в байтах', example: 2048 })
  size: number;

  @ApiProperty({
    description: 'Исходное имя файла',
    example: 'carrot.png',
    nullable: true,
    required: false,
  })
  originalName: string | null;

  @ApiProperty({
    description: 'Дата создания',
    type: String,
    format: 'date-time',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Дата обновления',
    type: String,
    format: 'date-time',
  })
  updatedAt: Date;
}
