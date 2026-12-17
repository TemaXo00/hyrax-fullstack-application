import { basename } from 'node:path';

import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '@org/database';
import { FILE_ALLOWED_MIME_TYPES } from '@org/types';
import { FILE_CONFIG } from '@org/validation-config';
import { FILE_MESSAGES } from '@org/validation-messages';

import { CloudinaryFileStorageService } from './storage/cloudinary-file.storage';
import { LocalFileStorageService } from './storage/local-file.storage';

import type {
  FileStorage,
  FileUploadInput,
} from './storage/file-storage.types';
import type { File as FileRecord } from '@org/database';
import type { FileEntity, FileProvider } from '@org/types';
import type { Readable } from 'node:stream';

export interface FileDownload {
  file: FileEntity;
  stream: Readable | null;
}

@Injectable()
export class FileService {
  constructor(
    private readonly db: DatabaseService,
    private readonly config: ConfigService,
    private readonly local: LocalFileStorageService,
    private readonly cloudinary: CloudinaryFileStorageService,
  ) {}

  async upload(input: FileUploadInput): Promise<FileEntity> {
    const mimeType = this.validateUpload(input);
    const uploadInput: FileUploadInput = { ...input, mimeType };

    const provider = this.getActiveProvider();
    const storage = this.getStorage(provider);
    const stored = await storage.upload(uploadInput);

    try {
      const file = await this.db.file.create({
        data: {
          storageKey: stored.key,
          url: stored.url,
          provider,
          mimeType,
          size: input.size,
          originalName: this.normalizeOriginalName(input.originalName),
        },
      });

      return this.toEntity(file);
    } catch (error) {
      await storage.delete(stored.key).catch(() => undefined);
      throw error;
    }
  }

  async getFile(fileId: string): Promise<FileEntity> {
    return this.toEntity(await this.findFile(fileId));
  }

  async getDownload(fileId: string): Promise<FileDownload> {
    const file = await this.findFile(fileId);
    const entity = this.toEntity(file);

    if (file.provider === 'CLOUDINARY') {
      return { file: entity, stream: null };
    }

    const stream = await this.local.createReadStream(file.storageKey);

    return { file: entity, stream };
  }

  async deleteFile(fileId: string): Promise<void> {
    const file = await this.findFile(fileId);
    const storage = this.getStorage(file.provider);

    await storage.delete(file.storageKey);
    await this.db.file.delete({ where: { id: fileId } });
  }

  async ensureExists(fileId: string | null | undefined): Promise<void> {
    if (!fileId) {
      return;
    }

    const file = await this.db.file.findUnique({
      where: { id: fileId },
      select: { id: true },
    });

    if (!file) {
      throw new NotFoundException(FILE_MESSAGES.NOT_FOUND);
    }
  }

  private async findFile(fileId: string): Promise<FileRecord> {
    const file = await this.db.file.findUnique({ where: { id: fileId } });

    if (!file) {
      throw new NotFoundException(FILE_MESSAGES.NOT_FOUND);
    }

    return file;
  }

  private validateUpload(input: FileUploadInput): string {
    if (!input.buffer || input.size <= 0) {
      throw new BadRequestException(FILE_MESSAGES.EMPTY);
    }

    if (input.size > this.getMaxFileSize()) {
      throw new BadRequestException(FILE_MESSAGES.INVALID_SIZE);
    }

    const mimeType = input.mimeType.toLowerCase();

    if (!FILE_ALLOWED_MIME_TYPES.includes(mimeType)) {
      throw new BadRequestException(FILE_MESSAGES.INVALID_MIME_TYPE);
    }

    return mimeType;
  }

  private getMaxFileSize(): number {
    const configured = Number(
      this.config.get<string>('HYRAX_STORAGE_MAX_FILE_SIZE_BYTES'),
    );

    return Number.isFinite(configured) && configured > 0
      ? configured
      : FILE_CONFIG.MAX_FILE_SIZE_BYTES;
  }

  private getActiveProvider(): FileProvider {
    const configured =
      this.config.get<string>('HYRAX_STORAGE_DRIVER') ??
      FILE_CONFIG.DEFAULT_DRIVER;
    const driver = configured.toLowerCase();

    if (driver === 'local') {
      return 'LOCAL';
    }

    if (driver === 'cloudinary') {
      return 'CLOUDINARY';
    }

    throw new InternalServerErrorException(
      FILE_MESSAGES.INVALID_STORAGE_DRIVER,
    );
  }

  private getStorage(provider: FileProvider): FileStorage {
    return provider === 'CLOUDINARY' ? this.cloudinary : this.local;
  }

  private toEntity(file: FileRecord): FileEntity {
    return {
      id: file.id,
      url: file.url ?? this.buildLocalUrl(file.id),
      provider: file.provider,
      mimeType: file.mimeType,
      size: file.size,
      originalName: file.originalName,
      createdAt: file.createdAt,
      updatedAt: file.updatedAt,
    };
  }

  private buildLocalUrl(fileId: string): string {
    const baseUrl =
      this.config.get<string>('HYRAX_STORAGE_PUBLIC_URL') ?? '/api/files';

    return `${baseUrl.replace(/\/+$/, '')}/${fileId}/content`;
  }

  private normalizeOriginalName(originalName: string): string {
    return basename(originalName).slice(
      0,
      FILE_CONFIG.ORIGINAL_NAME_MAX_LENGTH,
    );
  }
}
