import { getApiErrorMessage, uploadFile } from '@org/api-client';
import { describe, expect, it, vi } from 'vitest';

import { useImageUpload } from './useImageUpload';

vi.mock('@org/api-client', () => ({
  getApiErrorMessage: vi.fn(),
  uploadFile: vi.fn(),
}));

const mockedUpload = vi.mocked(uploadFile);
const mockedErrorMessage = vi.mocked(getApiErrorMessage);

describe('useImageUpload', () => {
  it('uploads a file and returns its id', async () => {
    mockedUpload.mockResolvedValue({ id: 'file-1' } as never);

    const { uploading, error, upload } = useImageUpload();
    const pending = upload(new File(['x'], 'pet.png', { type: 'image/png' }));

    expect(uploading.value).toBe(true);

    await expect(pending).resolves.toBe('file-1');
    expect(uploading.value).toBe(false);
    expect(error.value).toBeNull();
  });

  it('exposes the API error and returns null', async () => {
    mockedUpload.mockRejectedValue(new Error('boom'));
    mockedErrorMessage.mockReturnValue('Не удалось загрузить файл.');

    const { uploading, error, upload } = useImageUpload();

    await expect(
      upload(new File(['x'], 'pet.png', { type: 'image/png' })),
    ).resolves.toBeNull();
    expect(error.value).toBe('Не удалось загрузить файл.');
    expect(uploading.value).toBe(false);
  });

  it('resets the state manually', () => {
    const { uploading, error, reset } = useImageUpload();

    uploading.value = true;
    error.value = 'Ошибка';
    reset();

    expect(uploading.value).toBe(false);
    expect(error.value).toBeNull();
  });
});
