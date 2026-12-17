import { FILE_ADMIN_ROUTES, FILE_ROUTES } from '@org/types';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { deleteFile, getFile, getFileContentUrl, uploadFile } from './file.api';
import { request } from './http';

vi.mock('./http', () => ({
  request: vi.fn(),
}));

const mockedRequest = vi.mocked(request);

const file = {
  id: 'file-1',
  url: 'https://cdn.example.com/file-1.png',
  mimeType: 'image/png',
  size: 1024,
} as never;

beforeEach(() => {
  mockedRequest.mockReset();
  mockedRequest.mockResolvedValue(file);
});

describe('file api', () => {
  it('builds a public content URL', () => {
    expect(getFileContentUrl('file-1')).toBe(
      `/api/${FILE_ROUTES.BASE}/file-1/content`,
    );
  });

  it('loads file metadata and deletes files through admin routes', async () => {
    await getFile('file-1');
    await deleteFile('file-1');

    expect(mockedRequest).toHaveBeenNthCalledWith(
      1,
      `/${FILE_ROUTES.BASE}/file-1`,
    );
    expect(mockedRequest).toHaveBeenNthCalledWith(
      2,
      `/${FILE_ADMIN_ROUTES.BASE}/file-1`,
      { method: 'DELETE' },
    );
  });

  it('uploads a file as multipart form data', async () => {
    const upload = new File(['payload'], 'pet.png', { type: 'image/png' });

    await uploadFile(upload);

    const [path, options] = mockedRequest.mock.calls[0] ?? [];

    expect(path).toBe(`/${FILE_ADMIN_ROUTES.BASE}`);
    expect(options?.method).toBe('POST');
    expect(options?.body).toBeInstanceOf(FormData);
    expect((options?.body as FormData).get('file')).toBe(upload);
  });
});
