import { FILE_ADMIN_ROUTES, FILE_ROUTES } from '@org/types';

import { request } from './http';

import type { Serialized } from './types';
import type { FileEntity } from '@org/types';

export type FileView = Serialized<FileEntity>;

/**
 * Публичный URL содержимого файла. Подходит и для локального хранилища,
 * и для Cloudinary: сервер сам перенаправит запрос.
 */
export function getFileContentUrl(fileId: string): string {
  return `/api/${FILE_ROUTES.BASE}/${fileId}/content`;
}

export async function getFile(fileId: string): Promise<FileView> {
  return await request<FileView>(`/${FILE_ROUTES.BASE}/${fileId}`);
}

export async function uploadFile(file: File): Promise<FileView> {
  const formData = new FormData();

  formData.append('file', file);

  return await request<FileView>(
    `/${FILE_ADMIN_ROUTES.BASE}${FILE_ADMIN_ROUTES.UPLOAD}`,
    {
      method: 'POST',
      body: formData,
    },
  );
}

export async function deleteFile(fileId: string): Promise<void> {
  await request<void>(`/${FILE_ADMIN_ROUTES.BASE}/${fileId}`, {
    method: 'DELETE',
  });
}
