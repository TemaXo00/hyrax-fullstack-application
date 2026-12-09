import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { InternalServerErrorException, NotFoundException } from '@nestjs/common';

import { LocalFileStorageService } from './local-file.storage';

import type { ConfigService } from '@nestjs/config';
import type { Readable } from 'node:stream';

function collect(stream: Readable): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    stream.on('data', (chunk: Buffer) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

describe('LocalFileStorageService', () => {
  let root: string;
  let service: LocalFileStorageService;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'hyrax-storage-'));
    const config = {
      get: jest.fn((key: string, fallback?: unknown) =>
        key === 'HYRAX_STORAGE_LOCAL_ROOT' ? root : fallback,
      ),
    };

    service = new LocalFileStorageService(
      config as unknown as ConfigService,
    );
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('writes an uploaded file with a generated key and extension', async () => {
    const buffer = Buffer.from('image');

    const stored = await service.upload({
      buffer,
      mimeType: 'image/png',
      originalName: 'carrot.png',
      size: buffer.length,
    });

    expect(stored.key).toMatch(/^\d{4}\/\d{2}\/.+\.png$/);
    expect(stored.url).toBeNull();
    await expect(stat(join(root, stored.key))).resolves.toBeDefined();
    await expect(readFile(join(root, stored.key))).resolves.toEqual(buffer);
  });

  it('creates a read stream for a stored file', async () => {
    const buffer = Buffer.from('image');
    const stored = await service.upload({
      buffer,
      mimeType: 'image/webp',
      originalName: 'carrot.webp',
      size: buffer.length,
    });

    const stream = await service.createReadStream(stored.key);

    await expect(collect(stream)).resolves.toEqual(buffer);
  });

  it('throws when a stored file is missing', async () => {
    await expect(
      service.createReadStream('2026/12/missing.png'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a key that escapes the storage root', async () => {
    await expect(
      service.createReadStream('../../etc/passwd'),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('rejects an absolute key', async () => {
    await expect(
      service.createReadStream('/etc/passwd'),
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('ignores deletion of an already missing file', async () => {
    await expect(
      service.delete('2026/12/missing.png'),
    ).resolves.toBeUndefined();
  });
});
