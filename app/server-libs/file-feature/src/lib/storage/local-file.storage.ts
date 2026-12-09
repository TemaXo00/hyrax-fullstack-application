import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, relative, resolve } from 'node:path';

import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FILE_CONFIG } from '@org/validation-config';
import { FILE_MESSAGES } from '@org/validation-messages';

import type {
  FileStorage,
  FileUploadInput,
  StoredFile,
} from './file-storage.types';
import type { Readable } from 'node:stream';

const MIME_EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

@Injectable()
export class LocalFileStorageService implements FileStorage {
  private readonly root: string;

  constructor(private readonly config: ConfigService) {
    this.root = resolve(
      this.config.get<string>(
        'HYRAX_STORAGE_LOCAL_ROOT',
        FILE_CONFIG.LOCAL_ROOT_DEFAULT,
      ),
    );
  }

  async upload(input: FileUploadInput): Promise<StoredFile> {
    const key = this.buildKey(input.mimeType);
    const path = this.resolveKey(key);

    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, input.buffer, { flag: 'wx' });

    return { key, url: null };
  }

  async delete(key: string): Promise<void> {
    const path = this.resolveKey(key);

    try {
      await unlink(path);
    } catch (error) {
      if (this.isMissingFileError(error)) {
        return;
      }

      throw error;
    }
  }

  async createReadStream(key: string): Promise<Readable> {
    const path = this.resolveKey(key);

    try {
      await access(path);
    } catch {
      throw new NotFoundException(FILE_MESSAGES.NOT_FOUND);
    }

    return createReadStream(path);
  }

  private buildKey(mimeType: string): string {
    const now = new Date();
    const year = String(now.getUTCFullYear());
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const extension = MIME_EXTENSIONS[mimeType] ?? '';

    return `${year}/${month}/${randomUUID()}${extension}`;
  }

  private resolveKey(key: string): string {
    if (!key || key.length > FILE_CONFIG.STORAGE_KEY_MAX_LENGTH) {
      throw new InternalServerErrorException(FILE_MESSAGES.STORAGE_INVALID_KEY);
    }

    const path = resolve(this.root, key);
    const relativeKey = relative(this.root, path);

    if (
      isAbsolute(key) ||
      !relativeKey ||
      relativeKey.startsWith('..') ||
      isAbsolute(relativeKey)
    ) {
      throw new InternalServerErrorException(FILE_MESSAGES.STORAGE_INVALID_KEY);
    }

    return path;
  }

  private isMissingFileError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as NodeJS.ErrnoException).code === 'ENOENT'
    );
  }
}
