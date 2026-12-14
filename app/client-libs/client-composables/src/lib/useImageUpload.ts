import { getApiErrorMessage, uploadFile } from '@org/api-client';
import { ref } from 'vue';

import type { Ref } from 'vue';

export interface ImageUploadResult {
  uploading: Ref<boolean>;
  error: Ref<string | null>;
  upload: (file: File) => Promise<string | null>;
  reset: () => void;
}

export function useImageUpload(): ImageUploadResult {
  const uploading = ref(false);
  const error = ref<string | null>(null);

  async function upload(file: File): Promise<string | null> {
    uploading.value = true;
    error.value = null;

    try {
      const result = await uploadFile(file);

      return result.id;
    } catch (requestError) {
      error.value = getApiErrorMessage(requestError);

      return null;
    } finally {
      uploading.value = false;
    }
  }

  function reset(): void {
    uploading.value = false;
    error.value = null;
  }

  return { uploading, error, upload, reset };
}
