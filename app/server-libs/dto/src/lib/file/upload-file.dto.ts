import { ApiProperty } from '@nestjs/swagger';

export class UploadFileDto {
  @ApiProperty({
    description: 'Файл изображения',
    type: 'string',
    format: 'binary',
  })
  file: string;
}
