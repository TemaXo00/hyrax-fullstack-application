import { InternalServerErrorException } from '@nestjs/common';
import { v2 as cloudinary } from 'cloudinary';

import { CloudinaryFileStorageService } from './cloudinary-file.storage';

import type { ConfigService } from '@nestjs/config';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    uploader: {
      upload_stream: jest.fn(),
      destroy: jest.fn(),
    },
  },
}));

const uploadStream = cloudinary.uploader.upload_stream as jest.Mock;
const destroy = cloudinary.uploader.destroy as jest.Mock;
const configure = cloudinary.config as jest.Mock;

const CLOUDINARY_ENV = {
  HYRAX_CLOUDINARY_CLOUD_NAME: 'hyrax',
  HYRAX_CLOUDINARY_API_KEY: 'key',
  HYRAX_CLOUDINARY_API_SECRET: 'secret',
  HYRAX_CLOUDINARY_FOLDER: 'hyrax-assets',
};

function setup(overrides: Record<string, string | undefined> = {}): {
  service: CloudinaryFileStorageService;
  config: { get: jest.Mock };
} {
  const values: Record<string, string | undefined> = {
    ...CLOUDINARY_ENV,
    ...overrides,
  };
  const config = {
    get: jest.fn((key: string) => values[key]),
  };

  return {
    service: new CloudinaryFileStorageService(
      config as unknown as ConfigService,
    ),
    config,
  };
}

describe('CloudinaryFileStorageService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('uploads a buffer and returns the public id and secure url', async () => {
    const { service } = setup();
    const buffer = Buffer.from('image');

    uploadStream.mockImplementation(
      (
        _options: unknown,
        callback: (
          error: unknown,
          response: { public_id: string; secure_url: string },
        ) => void,
      ) => ({
        end: () =>
          callback(undefined, {
            public_id: 'hyrax-assets/file',
            secure_url: 'https://cdn.example.com/file.png',
          }),
      }),
    );

    const stored = await service.upload({
      buffer,
      mimeType: 'image/png',
      originalName: 'carrot.png',
      size: buffer.length,
    });

    expect(configure).toHaveBeenCalledWith(
      expect.objectContaining({
        cloud_name: 'hyrax',
        api_key: 'key',
        api_secret: 'secret',
      }),
    );
    expect(uploadStream).toHaveBeenCalledWith(
      expect.objectContaining({ folder: 'hyrax-assets' }),
      expect.any(Function),
    );
    expect(stored).toEqual({
      key: 'hyrax-assets/file',
      url: 'https://cdn.example.com/file.png',
    });
  });

  it('throws when upload fails', async () => {
    const { service } = setup();

    uploadStream.mockImplementation(
      (_options: unknown, callback: (error: unknown) => void) => ({
        end: () => callback(new Error('upload failed')),
      }),
    );

    await expect(
      service.upload({
        buffer: Buffer.from('image'),
        mimeType: 'image/png',
        originalName: 'carrot.png',
        size: 5,
      }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('destroys the remote asset on delete', async () => {
    const { service } = setup();

    destroy.mockResolvedValue({ result: 'ok' });

    await service.delete('hyrax-assets/file');

    expect(destroy).toHaveBeenCalledWith('hyrax-assets/file', {
      resource_type: 'image',
      invalidate: true,
    });
  });

  it('throws when Cloudinary is not configured', async () => {
    const { service } = setup({ HYRAX_CLOUDINARY_API_SECRET: undefined });

    await expect(
      service.upload({
        buffer: Buffer.from('image'),
        mimeType: 'image/png',
        originalName: 'carrot.png',
        size: 5,
      }),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('does not support reading content directly', async () => {
    const { service } = setup();

    await expect(
      service.createReadStream('hyrax-assets/file'),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
