import {
  BadRequestException,
  Param,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes } from '@nestjs/swagger';
import { FileResponseDto, UploadFileDto } from '@org/dto';
import {
  DELETEProtectedMethod,
  HTTPController,
  POSTProtectedMethod,
} from '@org/http-decorators';
import { FILE_ADMIN_ROUTES } from '@org/types';
import { FILE_CONFIG } from '@org/validation-config';
import { FILE_MESSAGES } from '@org/validation-messages';

import { FileService } from './file.service';

import type { FileEntity } from '@org/types';

@HTTPController({
  path: FILE_ADMIN_ROUTES.BASE,
  tag: 'Files / Admin',
})
export class FileAdminController {
  constructor(private readonly service: FileService) {}

  @POSTProtectedMethod({
    path: FILE_ADMIN_ROUTES.UPLOAD,
    summary: 'Загрузка файла',
    operationDesc:
      'Загружает файл изображения в выбранное хранилище и сохраняет его метаданные. Доступно только администраторам. Возвращаемый тип данных - FileEntity.',
    requestDto: UploadFileDto,
    requestDescription: 'Файл изображения',
    responseDto: FileResponseDto,
    roles: ['ADMIN'],
  })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: FILE_CONFIG.MAX_FILE_SIZE_BYTES },
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<FileEntity> {
    if (!file) {
      throw new BadRequestException(FILE_MESSAGES.EMPTY);
    }

    return await this.service.upload({
      buffer: file.buffer,
      mimeType: file.mimetype,
      originalName: file.originalname,
      size: file.size,
    });
  }

  @DELETEProtectedMethod({
    path: FILE_ADMIN_ROUTES.ITEM,
    summary: 'Удаление файла',
    operationDesc:
      'Удаляет файл из хранилища и его метаданные. Доступно только администраторам. Возвращаемый тип данных - void.',
    errors: [
      {
        status: 404,
        description: 'Файл не найден',
        message: FILE_MESSAGES.NOT_FOUND,
      },
    ],
    roles: ['ADMIN'],
  })
  async deleteFile(@Param('id') id: string): Promise<void> {
    await this.service.deleteFile(id);
  }
}
