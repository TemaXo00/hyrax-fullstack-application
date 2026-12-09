import { randomUUID } from 'node:crypto';

import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FILE_CONFIG } from '@org/validation-config';
import { FILE_MESSAGES } from '@org/validation-messages';
import { v2 as cloudinary } from 'cloudinary';

import type {
  FileStorage,
  FileUploadInput,
  StoredFile,
} from './file-storage.types';
import type { UploadApiOptions, UploadApiResponse } from 'cloudinary';
import type { Readable } from 'node:stream';

@Injectable()
export class CloudinaryFileStorageService implements FileStorage {
  constructor(private readonly config: ConfigService) {}

  async upload(input: FileUploadInput): Promise<StoredFile> {
    this.configure();

    const response = await this.uploadBuffer(input);

    return {
      key: response.public_id,
      url: response.secure_url,
    };
  }

  async delete(key: string): Promise<void> {
    this.configure();

    await cloudinary.uploader.destroy(key, {
      resource_type: 'image',
      invalidate: true,
    });
  }

  async createReadStream(_key: string): Promise<Readable> {
    throw new InternalServerErrorException(
      FILE_MESSAGES.STORAGE_NOT_CONFIGURED,
    );
  }

  private async uploadBuffer(
    input: FileUploadInput,
  ): Promise<UploadApiResponse> {
    const options: UploadApiOptions = {
      folder: this.config.get<string>(
        'HYRAX_CLOUDINARY_FOLDER',
        FILE_CONFIG.CLOUDINARY_FOLDER_DEFAULT,
      ),
      public_id: randomUUID(),
      resource_type: 'image',
    };

    return await new Promise<UploadApiResponse>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        options,
        (error, response) => {
          if (error || !response) {
            reject(
              new InternalServerErrorException(FILE_MESSAGES.UPLOAD_FAILED),
            );
            return;
          }

          resolve(response);
        },
      );

      stream.end(input.buffer);
    });
  }

  private configure(): void {
    const cloudName = this.config.get<string>('HYRAX_CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('HYRAX_CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('HYRAX_CLOUDINARY_API_SECRET');

    if (!cloudName || !apiKey || !apiSecret) {
      throw new InternalServerErrorException(
        FILE_MESSAGES.STORAGE_NOT_CONFIGURED,
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
  }
}
