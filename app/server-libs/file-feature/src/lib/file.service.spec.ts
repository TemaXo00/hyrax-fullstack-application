import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { FILE_MESSAGES } from '@org/validation-messages';

import { FileService } from './file.service';

import type { CloudinaryFileStorageService } from './storage/cloudinary-file.storage';
import type { LocalFileStorageService } from './storage/local-file.storage';
import type { ConfigService } from '@nestjs/config';
import type { DatabaseService, File as FileRecord } from '@org/database';
import type { Readable } from 'node:stream';

const NOW = new Date('2026-12-09T12:00:00.000Z');
const FILE_ID = 'file-1';

function buildFile(overrides: Partial<FileRecord> = {}): FileRecord {
  return {
    id: FILE_ID,
    storageKey: '2026/12/file.png',
    url: null,
    provider: 'LOCAL',
    mimeType: 'image/png',
    size: 1024,
    originalName: 'carrot.png',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function setup(): {
  service: FileService;
  db: { file: { create: jest.Mock; findUnique: jest.Mock; delete: jest.Mock } };
  config: { get: jest.Mock };
  local: { upload: jest.Mock; delete: jest.Mock; createReadStream: jest.Mock };
  cloudinary: {
    upload: jest.Mock;
    delete: jest.Mock;
    createReadStream: jest.Mock;
  };
} {
  const db = {
    file: {
      create: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
  };
  const config = {
    get: jest.fn(
      (key: string, fallback?: unknown) =>
        ({
          HYRAX_STORAGE_DRIVER: 'local',
          HYRAX_STORAGE_PUBLIC_URL: 'http://localhost:3000/api/files',
        })[key] ?? fallback,
    ),
  };
  const local = {
    upload: jest.fn(),
    delete: jest.fn(),
    createReadStream: jest.fn(),
  };
  const cloudinary = {
    upload: jest.fn(),
    delete: jest.fn(),
    createReadStream: jest.fn(),
  };

  const service = new FileService(
    db as unknown as DatabaseService,
    config as unknown as ConfigService,
    local as unknown as LocalFileStorageService,
    cloudinary as unknown as CloudinaryFileStorageService,
  );

  return { service, db, config, local, cloudinary };
}

describe('FileService', () => {
  describe('upload', () => {
    it('stores a file locally and persists its metadata', async () => {
      const { service, db, local } = setup();
      const buffer = Buffer.from('image');

      local.upload.mockResolvedValue({ key: '2026/12/file.png', url: null });
      db.file.create.mockResolvedValue(buildFile());

      const result = await service.upload({
        buffer,
        mimeType: 'image/png',
        originalName: 'carrot.png',
        size: buffer.length,
      });

      expect(local.upload).toHaveBeenCalledWith(
        expect.objectContaining({ mimeType: 'image/png' }),
      );
      expect(db.file.create).toHaveBeenCalledWith({
        data: {
          storageKey: '2026/12/file.png',
          url: null,
          provider: 'LOCAL',
          mimeType: 'image/png',
          size: buffer.length,
          originalName: 'carrot.png',
        },
      });
      expect(result.url).toBe('http://localhost:3000/api/files/file-1/content');
    });

    it('uses Cloudinary when it is the configured driver', async () => {
      const { service, db, config, local, cloudinary } = setup();
      const buffer = Buffer.from('image');

      config.get.mockImplementation(
        (key: string, fallback?: unknown) =>
          ({
            HYRAX_STORAGE_DRIVER: 'cloudinary',
          })[key] ?? fallback,
      );
      cloudinary.upload.mockResolvedValue({
        key: 'hyrax/file',
        url: 'https://cdn.example.com/file.png',
      });
      db.file.create.mockResolvedValue(
        buildFile({
          provider: 'CLOUDINARY',
          storageKey: 'hyrax/file',
          url: 'https://cdn.example.com/file.png',
        }),
      );

      const result = await service.upload({
        buffer,
        mimeType: 'image/png',
        originalName: 'carrot.png',
        size: buffer.length,
      });

      expect(local.upload).not.toHaveBeenCalled();
      expect(cloudinary.upload).toHaveBeenCalled();
      expect(result.provider).toBe('CLOUDINARY');
      expect(result.url).toBe('https://cdn.example.com/file.png');
    });

    it('rejects an empty file', async () => {
      const { service } = setup();

      await expect(
        service.upload({
          buffer: Buffer.alloc(0),
          mimeType: 'image/png',
          originalName: 'empty.png',
          size: 0,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a file that is too large', async () => {
      const { service } = setup();

      await expect(
        service.upload({
          buffer: Buffer.from('image'),
          mimeType: 'image/png',
          originalName: 'big.png',
          size: 6 * 1024 * 1024,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects an unsupported MIME type', async () => {
      const { service } = setup();

      await expect(
        service.upload({
          buffer: Buffer.from('data'),
          mimeType: 'application/pdf',
          originalName: 'doc.pdf',
          size: 4,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('removes the stored file when metadata creation fails', async () => {
      const { service, db, local } = setup();
      const buffer = Buffer.from('image');

      local.upload.mockResolvedValue({ key: '2026/12/file.png', url: null });
      local.delete.mockResolvedValue(undefined);
      db.file.create.mockRejectedValue(new Error('db failed'));

      await expect(
        service.upload({
          buffer,
          mimeType: 'image/png',
          originalName: 'carrot.png',
          size: buffer.length,
        }),
      ).rejects.toThrow('db failed');

      expect(local.delete).toHaveBeenCalledWith('2026/12/file.png');
    });

    it('rejects an unknown storage driver', async () => {
      const { service, config } = setup();
      const buffer = Buffer.from('image');

      config.get.mockReturnValue('unknown');

      await expect(
        service.upload({
          buffer,
          mimeType: 'image/png',
          originalName: 'carrot.png',
          size: buffer.length,
        }),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  describe('getFile', () => {
    it('returns file metadata with a local content URL', async () => {
      const { service, db } = setup();

      db.file.findUnique.mockResolvedValue(buildFile());

      const result = await service.getFile(FILE_ID);

      expect(result.url).toBe('http://localhost:3000/api/files/file-1/content');
    });

    it('throws when the file does not exist', async () => {
      const { service, db } = setup();

      db.file.findUnique.mockResolvedValue(null);

      await expect(service.getFile(FILE_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('getDownload', () => {
    it('streams a local file', async () => {
      const { service, db, local } = setup();
      const stream = {} as Readable;

      db.file.findUnique.mockResolvedValue(buildFile());
      local.createReadStream.mockResolvedValue(stream);

      const result = await service.getDownload(FILE_ID);

      expect(local.createReadStream).toHaveBeenCalledWith('2026/12/file.png');
      expect(result.stream).toBe(stream);
    });

    it('returns no stream for a Cloudinary file', async () => {
      const { service, db, local } = setup();

      db.file.findUnique.mockResolvedValue(
        buildFile({ provider: 'CLOUDINARY' }),
      );

      const result = await service.getDownload(FILE_ID);

      expect(local.createReadStream).not.toHaveBeenCalled();
      expect(result.stream).toBeNull();
    });
  });

  describe('deleteFile', () => {
    it('deletes the stored file and its metadata', async () => {
      const { service, db, local } = setup();

      db.file.findUnique.mockResolvedValue(buildFile());
      local.delete.mockResolvedValue(undefined);
      db.file.delete.mockResolvedValue(buildFile());

      await service.deleteFile(FILE_ID);

      expect(local.delete).toHaveBeenCalledWith('2026/12/file.png');
      expect(db.file.delete).toHaveBeenCalledWith({ where: { id: FILE_ID } });
    });

    it('throws when the file does not exist', async () => {
      const { service, db } = setup();

      db.file.findUnique.mockResolvedValue(null);

      await expect(service.deleteFile(FILE_ID)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('ensureExists', () => {
    it('does nothing for an empty identifier', async () => {
      const { service, db } = setup();

      await service.ensureExists(null);

      expect(db.file.findUnique).not.toHaveBeenCalled();
    });

    it('passes when the file exists', async () => {
      const { service, db } = setup();

      db.file.findUnique.mockResolvedValue({ id: FILE_ID });

      await expect(service.ensureExists(FILE_ID)).resolves.toBeUndefined();
    });

    it('throws when the file is missing', async () => {
      const { service, db } = setup();

      db.file.findUnique.mockResolvedValue(null);

      await expect(service.ensureExists(FILE_ID)).rejects.toThrow(
        FILE_MESSAGES.NOT_FOUND,
      );
    });
  });
});
