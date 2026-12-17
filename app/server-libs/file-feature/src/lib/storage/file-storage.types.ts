import type { Readable } from 'node:stream';

export interface FileUploadInput {
  buffer: Buffer;
  mimeType: string;
  originalName: string;
  size: number;
}

export interface StoredFile {
  key: string;
  url: string | null;
}

export interface FileStorage {
  upload(input: FileUploadInput): Promise<StoredFile>;
  delete(key: string): Promise<void>;
  createReadStream(key: string): Promise<Readable>;
}
