export const FILE_PROVIDERS = ['LOCAL', 'CLOUDINARY'] as const;

export type FileProvider = (typeof FILE_PROVIDERS)[number];

export const FILE_PROVIDER_LABELS: Record<FileProvider, string> = {
  LOCAL: 'Локальное хранилище',
  CLOUDINARY: 'Cloudinary',
};

export const FILE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export type FileMimeType = (typeof FILE_MIME_TYPES)[number];

export const FILE_ALLOWED_MIME_TYPES: readonly string[] = FILE_MIME_TYPES;

export interface FileEntity {
  id: string;
  url: string;
  provider: FileProvider;
  mimeType: string;
  size: number;
  originalName: string | null;
  createdAt: Date;
  updatedAt: Date;
}
