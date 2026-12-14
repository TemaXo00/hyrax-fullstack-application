import { Param, Res, StreamableFile } from '@nestjs/common';
import { FileResponseDto } from '@org/dto';
import { GETMethod, HTTPController } from '@org/http-decorators';
import { FILE_ROUTES } from '@org/types';
import { FILE_MESSAGES } from '@org/validation-messages';

import { FileService } from './file.service';

import type { FileEntity } from '@org/types';
import type { Response } from 'express';

@HTTPController({
  path: FILE_ROUTES.BASE,
  tag: 'Files',
})
export class FileController {
  constructor(private readonly service: FileService) {}

  @GETMethod({
    path: FILE_ROUTES.ITEM,
    summary: 'Файл по ID',
    operationDesc:
      'Возвращает метаданные файла и ссылку на его содержимое. Возвращаемый тип данных - FileEntity.',
    responseDto: FileResponseDto,
    errors: [
      {
        status: 404,
        description: 'Файл не найден',
        message: FILE_MESSAGES.NOT_FOUND,
      },
    ],
  })
  async getFile(@Param('id') id: string): Promise<FileEntity> {
    return await this.service.getFile(id);
  }

  @GETMethod({
    path: FILE_ROUTES.CONTENT,
    summary: 'Содержимое файла',
    operationDesc:
      'Возвращает содержимое файла. Для внешнего хранилища выполняется перенаправление по публичной ссылке.',
    responseDescription: 'Содержимое файла',
    errors: [
      {
        status: 404,
        description: 'Файл не найден',
        message: FILE_MESSAGES.NOT_FOUND,
      },
    ],
  })
  async getContent(
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile | void> {
    const download = await this.service.getDownload(id);

    if (!download.stream) {
      response.redirect(download.file.url);
      return;
    }

    response.set({
      'Content-Type': download.file.mimeType,
      'Content-Length': String(download.file.size),
      'Content-Disposition': 'inline',
      'Cache-Control': 'public, max-age=31536000, immutable',
    });

    return new StreamableFile(download.stream);
  }
}
