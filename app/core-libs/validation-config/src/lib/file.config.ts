export const FILE_CONFIG = {
  DRIVERS: ['local', 'cloudinary'] as const,
  DEFAULT_DRIVER: 'local',
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024,
  ORIGINAL_NAME_MAX_LENGTH: 255,
  STORAGE_KEY_MAX_LENGTH: 512,
  PUBLIC_URL_MAX_LENGTH: 2048,
  LOCAL_ROOT_DEFAULT: 'storage',
  CLOUDINARY_FOLDER_DEFAULT: 'hyrax',
  MESSAGE_MAX_LENGTH: 500,
} as const;

export type FileStorageDriver = (typeof FILE_CONFIG.DRIVERS)[number];
